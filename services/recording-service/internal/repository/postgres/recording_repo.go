package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"shadowflow/recording-service/internal/domain"
)

type RecordingRepository struct {
	pool *pgxpool.Pool
}

func NewRecordingRepository(pool *pgxpool.Pool) *RecordingRepository {
	return &RecordingRepository{pool: pool}
}

func (r *RecordingRepository) NextTakeNumber(ctx context.Context, lessonID string) (int32, error) {
	var next int32
	err := r.pool.QueryRow(ctx, `
		SELECT COALESCE(MAX(take_number), 0) + 1
		FROM recordings
		WHERE lesson_id = $1::uuid
	`, lessonID).Scan(&next)
	if err != nil {
		return 0, fmt.Errorf("query next take number: %w", err)
	}
	return next, nil
}

func (r *RecordingRepository) Create(ctx context.Context, rec *domain.Recording) (*domain.Recording, error) {
	err := r.pool.QueryRow(ctx, `
		INSERT INTO recordings (
			lesson_id, lesson_title, accent, take_number, line_index, total_lines,
			duration_ms, mime_type, audio_path, overall_score, timing_score,
			intonation_score, clarity_score, waveform_peaks, coaching_note
		)
		VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
		RETURNING id::text, created_at
	`,
		rec.LessonID, rec.LessonTitle, rec.Accent, rec.TakeNumber, rec.LineIndex, rec.TotalLines,
		rec.DurationMS, rec.MimeType, rec.AudioPath, rec.OverallScore, rec.TimingScore,
		rec.IntonationScore, rec.ClarityScore, rec.WaveformPeaks, rec.CoachingNote,
	).Scan(&rec.ID, &rec.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("insert recording: %w", err)
	}
	rec.ReviewStatus = "pending"
	return rec, nil
}

func (r *RecordingRepository) List(ctx context.Context, lessonID string, limit int32) ([]domain.Recording, error) {
	baseSelect := `
		SELECT
			r.id::text, r.lesson_id::text, r.lesson_title, r.accent, r.take_number, r.line_index, r.total_lines,
			r.duration_ms, r.mime_type, r.audio_path, r.overall_score, r.timing_score, r.intonation_score,
			r.clarity_score, r.waveform_peaks, r.coaching_note, r.created_at,
			(SELECT COUNT(*)::int FROM teacher_feedbacks tf WHERE tf.recording_id = r.id) AS feedback_count,
			COALESCE(
				(SELECT tf.status FROM teacher_feedbacks tf WHERE tf.recording_id = r.id ORDER BY tf.created_at DESC LIMIT 1),
				'pending'
			) AS review_status
		FROM recordings r
	`
	var (
		rows pgx.Rows
		err  error
	)
	if lessonID != "" {
		rows, err = r.pool.Query(ctx, baseSelect+` WHERE r.lesson_id = $1::uuid ORDER BY r.created_at DESC LIMIT $2`, lessonID, limit)
	} else {
		rows, err = r.pool.Query(ctx, baseSelect+` ORDER BY r.created_at DESC LIMIT $1`, limit)
	}
	if err != nil {
		return nil, fmt.Errorf("query recordings: %w", err)
	}
	defer rows.Close()

	var recs []domain.Recording
	for rows.Next() {
		var rec domain.Recording
		if err := rows.Scan(
			&rec.ID, &rec.LessonID, &rec.LessonTitle, &rec.Accent, &rec.TakeNumber, &rec.LineIndex, &rec.TotalLines,
			&rec.DurationMS, &rec.MimeType, &rec.AudioPath, &rec.OverallScore, &rec.TimingScore, &rec.IntonationScore,
			&rec.ClarityScore, &rec.WaveformPeaks, &rec.CoachingNote, &rec.CreatedAt,
			&rec.FeedbackCount, &rec.ReviewStatus,
		); err != nil {
			return nil, fmt.Errorf("scan recording: %w", err)
		}
		recs = append(recs, rec)
	}
	return recs, rows.Err()
}

func (r *RecordingRepository) GetByID(ctx context.Context, id string) (*domain.Recording, error) {
	var rec domain.Recording
	err := r.pool.QueryRow(ctx, `
		SELECT
			r.id::text, r.lesson_id::text, r.lesson_title, r.accent, r.take_number, r.line_index, r.total_lines,
			r.duration_ms, r.mime_type, r.audio_path, r.overall_score, r.timing_score, r.intonation_score,
			r.clarity_score, r.waveform_peaks, r.coaching_note, r.created_at,
			(SELECT COUNT(*)::int FROM teacher_feedbacks tf WHERE tf.recording_id = r.id) AS feedback_count,
			COALESCE(
				(SELECT tf.status FROM teacher_feedbacks tf WHERE tf.recording_id = r.id ORDER BY tf.created_at DESC LIMIT 1),
				'pending'
			) AS review_status
		FROM recordings r
		WHERE r.id = $1::uuid
	`, id).Scan(
		&rec.ID, &rec.LessonID, &rec.LessonTitle, &rec.Accent, &rec.TakeNumber, &rec.LineIndex, &rec.TotalLines,
		&rec.DurationMS, &rec.MimeType, &rec.AudioPath, &rec.OverallScore, &rec.TimingScore, &rec.IntonationScore,
		&rec.ClarityScore, &rec.WaveformPeaks, &rec.CoachingNote, &rec.CreatedAt,
		&rec.FeedbackCount, &rec.ReviewStatus,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrRecordingNotFound
		}
		return nil, fmt.Errorf("query recording by id: %w", err)
	}
	return &rec, nil
}

func (r *RecordingRepository) Delete(ctx context.Context, id string) error {
	tag, err := r.pool.Exec(ctx, `DELETE FROM recordings WHERE id = $1::uuid`, id)
	if err != nil {
		return fmt.Errorf("delete recording: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrRecordingNotFound
	}
	return nil
}

func (r *RecordingRepository) RecordPracticeMinute(ctx context.Context, minutes int32) error {
	_, err := r.pool.Exec(ctx, `
		INSERT INTO practice_sessions (practice_date, minutes_practiced, recordings_count)
		VALUES (CURRENT_DATE, $1, 1)
		ON CONFLICT (practice_date)
		DO UPDATE SET
			minutes_practiced = practice_sessions.minutes_practiced + EXCLUDED.minutes_practiced,
			recordings_count = practice_sessions.recordings_count + 1
	`, minutes)
	if err != nil {
		return fmt.Errorf("upsert practice session: %w", err)
	}
	return nil
}

func (r *RecordingRepository) GetUserStats(ctx context.Context) (*domain.UserStats, error) {
	stats := &domain.UserStats{
		WeeklyGoalMinutes: 105,
		DailyGoalMinutes:  15,
		WeekActivity:      make([]bool, 7),
	}

	err := r.pool.QueryRow(ctx, `
		SELECT
			COUNT(*)::int,
			COUNT(*) FILTER (WHERE created_at::date = CURRENT_DATE)::int,
			COALESCE(ROUND(AVG(overall_score))::int, 0)
		FROM recordings
	`).Scan(&stats.TotalRecordings, &stats.TodayRecordings, &stats.AvgMatchScore)
	if err != nil {
		return nil, fmt.Errorf("query recording aggregates: %w", err)
	}

	err = r.pool.QueryRow(ctx, `
		SELECT
			COALESCE(SUM(minutes_practiced) FILTER (WHERE practice_date >= CURRENT_DATE - 6), 0)::int,
			COALESCE(SUM(minutes_practiced) FILTER (WHERE practice_date = CURRENT_DATE), 0)::int,
			COUNT(*)::int
		FROM practice_sessions
		WHERE practice_date >= CURRENT_DATE - 30
	`).Scan(&stats.WeeklyMinutes, &stats.TodayMinutes, &stats.StreakDays)
	if err != nil {
		return nil, fmt.Errorf("query practice aggregates: %w", err)
	}

	rows, err := r.pool.Query(ctx, `
		SELECT practice_date
		FROM practice_sessions
		WHERE practice_date >= CURRENT_DATE - 6
	`)
	if err != nil {
		return nil, fmt.Errorf("query weekly activity: %w", err)
	}
	defer rows.Close()

	activeDates := make(map[string]bool)
	for rows.Next() {
		var d time.Time
		if scanErr := rows.Scan(&d); scanErr == nil {
			activeDates[d.Format("2006-01-02")] = true
		}
	}
	today := time.Now()
	for i := 0; i < 7; i++ {
		day := today.AddDate(0, 0, -(6 - i)).Format("2006-01-02")
		stats.WeekActivity[i] = activeDates[day]
	}

	return stats, nil
}

func (r *RecordingRepository) CreateFeedback(ctx context.Context, fb *domain.TeacherFeedback) (*domain.TeacherFeedback, error) {
	notesJSON, err := json.Marshal(fb.TimestampNotes)
	if err != nil {
		return nil, fmt.Errorf("marshal timestamp notes: %w", err)
	}
	err = r.pool.QueryRow(ctx, `
		INSERT INTO teacher_feedbacks (
			recording_id, teacher_name, rating, pronunciation_score, comment, timestamp_notes, status
		)
		VALUES ($1::uuid, $2, $3, $4, $5, $6::jsonb, $7)
		RETURNING id::text, created_at
	`,
		fb.RecordingID, fb.TeacherName, fb.Rating, fb.PronunciationScore, fb.Comment, string(notesJSON), fb.Status,
	).Scan(&fb.ID, &fb.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("insert teacher feedback: %w", err)
	}
	return fb, nil
}

func (r *RecordingRepository) ListFeedbacks(ctx context.Context, recordingID string) ([]domain.TeacherFeedback, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT
			id::text, recording_id::text, teacher_name, rating, pronunciation_score,
			comment, timestamp_notes::text, status, created_at
		FROM teacher_feedbacks
		WHERE recording_id = $1::uuid
		ORDER BY created_at DESC
	`, recordingID)
	if err != nil {
		return nil, fmt.Errorf("query teacher feedbacks: %w", err)
	}
	defer rows.Close()

	var list []domain.TeacherFeedback
	for rows.Next() {
		var fb domain.TeacherFeedback
		var notesRaw string
		if err := rows.Scan(
			&fb.ID, &fb.RecordingID, &fb.TeacherName, &fb.Rating, &fb.PronunciationScore,
			&fb.Comment, &notesRaw, &fb.Status, &fb.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan teacher feedback: %w", err)
		}
		if notesRaw != "" {
			_ = json.Unmarshal([]byte(notesRaw), &fb.TimestampNotes)
		}
		list = append(list, fb)
	}
	return list, rows.Err()
}

func (r *RecordingRepository) DeleteFeedback(ctx context.Context, id string) error {
	tag, err := r.pool.Exec(ctx, `DELETE FROM teacher_feedbacks WHERE id = $1::uuid`, id)
	if err != nil {
		return fmt.Errorf("delete teacher feedback: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrFeedbackNotFound
	}
	return nil
}
