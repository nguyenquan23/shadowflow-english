package postgres

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"shadowflow/lesson-service/internal/domain"
)

type LessonRepository struct {
	pool *pgxpool.Pool
}

func NewLessonRepository(pool *pgxpool.Pool) *LessonRepository {
	return &LessonRepository{pool: pool}
}

func (r *LessonRepository) List(ctx context.Context, filter domain.LessonFilter) ([]domain.Lesson, error) {
	query := `
		SELECT
			l.id::text, l.title, l.description, l.youtube_video_id, l.youtube_url,
			l.channel_name, l.level, l.accent, l.category, l.duration_sec,
			l.learner_count, COUNT(t.id)::int AS sentence_count, l.created_at
		FROM lessons l
		LEFT JOIN transcript_lines t ON t.lesson_id = l.id
		WHERE 1=1
	`
	var args []any
	argIdx := 1

	if filter.Category != "" && filter.Category != "Tất cả" && filter.Category != "Tất cả bài học" {
		query += fmt.Sprintf(" AND l.category = $%d", argIdx)
		args = append(args, filter.Category)
		argIdx++
	}
	if filter.Accent != "" {
		query += fmt.Sprintf(" AND l.accent = $%d", argIdx)
		args = append(args, filter.Accent)
		argIdx++
	}
	if filter.Search != "" {
		query += fmt.Sprintf(" AND (LOWER(l.title) LIKE $%d OR LOWER(l.description) LIKE $%d)", argIdx, argIdx)
		args = append(args, "%"+strings.ToLower(filter.Search)+"%")
		argIdx++
	}

	query += `
		GROUP BY l.id
		ORDER BY l.created_at DESC
	`

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, fmt.Errorf("query lessons: %w", err)
	}
	defer rows.Close()

	var lessons []domain.Lesson
	for rows.Next() {
		var l domain.Lesson
		if err := rows.Scan(
			&l.ID, &l.Title, &l.Description, &l.YouTubeVideoID, &l.YouTubeURL,
			&l.ChannelName, &l.Level, &l.Accent, &l.Category, &l.DurationSec,
			&l.LearnerCount, &l.SentenceCount, &l.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan lesson: %w", err)
		}
		lessons = append(lessons, l)
	}
	return lessons, rows.Err()
}

func (r *LessonRepository) GetByID(ctx context.Context, id string) (*domain.Lesson, error) {
	var l domain.Lesson
	err := r.pool.QueryRow(ctx, `
		SELECT
			id::text, title, description, youtube_video_id, youtube_url,
			channel_name, level, accent, category, duration_sec,
			learner_count, created_at
		FROM lessons
		WHERE id = $1::uuid
	`, id).Scan(
		&l.ID, &l.Title, &l.Description, &l.YouTubeVideoID, &l.YouTubeURL,
		&l.ChannelName, &l.Level, &l.Accent, &l.Category, &l.DurationSec,
		&l.LearnerCount, &l.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrLessonNotFound
		}
		return nil, fmt.Errorf("query lesson by id: %w", err)
	}

	lines, err := r.listTranscriptLines(ctx, id)
	if err != nil {
		return nil, err
	}
	l.Transcript = lines
	l.SentenceCount = int32(len(lines))
	return &l, nil
}

func (r *LessonRepository) CreateWithTranscript(ctx context.Context, lesson *domain.Lesson) (*domain.Lesson, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	err = tx.QueryRow(ctx, `
		INSERT INTO lessons (title, description, youtube_video_id, youtube_url, channel_name, level, accent, category, duration_sec, learner_count)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id::text, created_at
	`,
		lesson.Title, lesson.Description, lesson.YouTubeVideoID, lesson.YouTubeURL,
		lesson.ChannelName, lesson.Level, lesson.Accent, lesson.Category,
		lesson.DurationSec, lesson.LearnerCount,
	).Scan(&lesson.ID, &lesson.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("insert lesson: %w", err)
	}

	for i := range lesson.Transcript {
		line := &lesson.Transcript[i]
		err = tx.QueryRow(ctx, `
			INSERT INTO transcript_lines (lesson_id, line_index, start_sec, end_sec, text_en, phonetics, text_vi)
			VALUES ($1::uuid, $2, $3, $4, $5, $6, $7)
			RETURNING id::text
		`, lesson.ID, line.LineIndex, line.StartSec, line.EndSec, line.TextEN, line.Phonetics, line.TextVI).Scan(&line.ID)
		if err != nil {
			return nil, fmt.Errorf("insert transcript line %d: %w", i, err)
		}
	}
	lesson.SentenceCount = int32(len(lesson.Transcript))

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit tx: %w", err)
	}
	return lesson, nil
}

func (r *LessonRepository) ReplaceTranscript(ctx context.Context, lessonID string, lines []domain.TranscriptLine) ([]domain.TranscriptLine, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	if _, err := tx.Exec(ctx, `DELETE FROM transcript_lines WHERE lesson_id = $1::uuid`, lessonID); err != nil {
		return nil, fmt.Errorf("delete old transcript lines: %w", err)
	}

	for i := range lines {
		line := &lines[i]
		err := tx.QueryRow(ctx, `
			INSERT INTO transcript_lines (lesson_id, line_index, start_sec, end_sec, text_en, phonetics, text_vi)
			VALUES ($1::uuid, $2, $3, $4, $5, $6, $7)
			RETURNING id::text
		`, lessonID, line.LineIndex, line.StartSec, line.EndSec, line.TextEN, line.Phonetics, line.TextVI).Scan(&line.ID)
		if err != nil {
			return nil, fmt.Errorf("insert transcript line %d: %w", i, err)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit tx: %w", err)
	}
	return lines, nil
}

func (r *LessonRepository) listTranscriptLines(ctx context.Context, lessonID string) ([]domain.TranscriptLine, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id::text, line_index, start_sec, end_sec, text_en, phonetics, text_vi
		FROM transcript_lines
		WHERE lesson_id = $1::uuid
		ORDER BY line_index ASC
	`, lessonID)
	if err != nil {
		return nil, fmt.Errorf("query transcript lines: %w", err)
	}
	defer rows.Close()

	var lines []domain.TranscriptLine
	for rows.Next() {
		var line domain.TranscriptLine
		if err := rows.Scan(&line.ID, &line.LineIndex, &line.StartSec, &line.EndSec, &line.TextEN, &line.Phonetics, &line.TextVI); err != nil {
			return nil, fmt.Errorf("scan transcript line: %w", err)
		}
		lines = append(lines, line)
	}
	return lines, rows.Err()
}
