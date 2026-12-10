package usecase

import (
	"context"
	"fmt"
	"net/url"
	"regexp"
	"strings"

	"shadowflow/lesson-service/internal/domain"
	"shadowflow/lesson-service/internal/youtube"
)

var videoIDPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{11}$`)

type LessonUsecase struct {
	repo    domain.LessonRepository
	ytFetch *youtube.Fetcher
}

func NewLessonUsecase(repo domain.LessonRepository) *LessonUsecase {
	return &LessonUsecase{
		repo:    repo,
		ytFetch: youtube.NewFetcher(),
	}
}

func (u *LessonUsecase) ListLessons(ctx context.Context, filter domain.LessonFilter) ([]domain.Lesson, error) {
	filter.Category = strings.TrimSpace(filter.Category)
	filter.Accent = strings.TrimSpace(filter.Accent)
	filter.Search = strings.TrimSpace(filter.Search)

	lessons, err := u.repo.List(ctx, filter)
	if err != nil {
		return nil, fmt.Errorf("list lessons: %w", err)
	}
	return lessons, nil
}

func (u *LessonUsecase) GetLesson(ctx context.Context, id string) (*domain.Lesson, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, fmt.Errorf("%w: lesson id is required", domain.ErrInvalidInput)
	}
	lesson, err := u.repo.GetByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("get lesson %s: %w", id, err)
	}
	return lesson, nil
}

type ImportYouTubeInput struct {
	YouTubeURL  string
	Title       string
	Description string
	Level       string
	Accent      string
	Category    string
}

func (u *LessonUsecase) ImportYouTubeLesson(ctx context.Context, input ImportYouTubeInput) (*domain.Lesson, error) {
	videoID, err := ExtractYouTubeVideoID(input.YouTubeURL)
	if err != nil {
		return nil, err
	}

	meta := u.ytFetch.FetchMetadata(ctx, videoID)

	title := strings.TrimSpace(input.Title)
	if title == "" {
		title = meta.Title
	}
	description := strings.TrimSpace(input.Description)
	if description == "" {
		description = "Bài luyện Shadowing được nhúng trực tiếp từ YouTube với chế độ lặp đoạn A-B và thu âm so sánh."
	}
	level := defaultIfEmpty(input.Level, "B1 Trung cấp")
	accent := defaultIfEmpty(input.Accent, "US Accent")
	category := defaultIfEmpty(input.Category, "Giao tiếp hàng ngày")

	lesson := &domain.Lesson{
		Title:          title,
		Description:    description,
		YouTubeVideoID: videoID,
		YouTubeURL:     fmt.Sprintf("https://www.youtube.com/watch?v=%s", videoID),
		ChannelName:    meta.ChannelName,
		Level:          level,
		Accent:         accent,
		Category:       category,
		DurationSec:    meta.DurationSec,
		LearnerCount:   1,
		Transcript:     meta.Transcript,
	}

	created, err := u.repo.CreateWithTranscript(ctx, lesson)
	if err != nil {
		return nil, fmt.Errorf("create imported youtube lesson: %w", err)
	}
	return created, nil
}

func (u *LessonUsecase) UpdateTranscript(ctx context.Context, lessonID string, lines []domain.TranscriptLine) ([]domain.TranscriptLine, error) {
	lessonID = strings.TrimSpace(lessonID)
	if lessonID == "" {
		return nil, fmt.Errorf("%w: lesson id is required", domain.ErrInvalidInput)
	}
	for i := range lines {
		lines[i].LineIndex = int32(i)
		lines[i].TextEN = strings.TrimSpace(lines[i].TextEN)
		if lines[i].TextEN == "" || lines[i].EndSec <= lines[i].StartSec {
			return nil, fmt.Errorf("%w: invalid transcript line at index %d", domain.ErrInvalidInput, i)
		}
	}
	updated, err := u.repo.ReplaceTranscript(ctx, lessonID, lines)
	if err != nil {
		return nil, fmt.Errorf("replace transcript: %w", err)
	}
	return updated, nil
}

// ExtractYouTubeVideoID parses standard watch, short youtu.be, embed, and shorts URLs.
func ExtractYouTubeVideoID(raw string) (string, error) {
	raw = strings.TrimSpace(raw)
	if videoIDPattern.MatchString(raw) {
		return raw, nil
	}
	if !strings.HasPrefix(raw, "http://") && !strings.HasPrefix(raw, "https://") {
		raw = "https://" + raw
	}
	parsed, err := url.Parse(raw)
	if err != nil {
		return "", fmt.Errorf("%w: malformed url", domain.ErrInvalidYouTubeURL)
	}

	host := strings.ToLower(strings.TrimPrefix(parsed.Hostname(), "www."))
	var candidate string
	switch host {
	case "youtube.com", "m.youtube.com":
		if parsed.Path == "/watch" {
			candidate = parsed.Query().Get("v")
		} else {
			parts := strings.Split(strings.Trim(parsed.Path, "/"), "/")
			if len(parts) >= 2 && (parts[0] == "embed" || parts[0] == "shorts" || parts[0] == "live") {
				candidate = parts[1]
			}
		}
	case "youtu.be":
		parts := strings.Split(strings.Trim(parsed.Path, "/"), "/")
		if len(parts) >= 1 {
			candidate = parts[0]
		}
	default:
		return "", fmt.Errorf("%w: unsupported host %s", domain.ErrInvalidYouTubeURL, host)
	}

	if !videoIDPattern.MatchString(candidate) {
		return "", fmt.Errorf("%w: missing or invalid 11-character video id", domain.ErrInvalidYouTubeURL)
	}
	return candidate, nil
}

func defaultIfEmpty(val, fallback string) string {
	val = strings.TrimSpace(val)
	if val == "" {
		return fallback
	}
	return val
}
