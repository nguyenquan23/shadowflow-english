package usecase

import (
	"context"
	"fmt"
	"net/url"
	"regexp"
	"strings"

	"shadowflow/lesson-service/internal/domain"
)

var videoIDPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{11}$`)

type LessonUsecase struct {
	repo domain.LessonRepository
}

func NewLessonUsecase(repo domain.LessonRepository) *LessonUsecase {
	return &LessonUsecase{repo: repo}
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

	title := strings.TrimSpace(input.Title)
	if title == "" {
		title = fmt.Sprintf("YouTube Shadowing (%s)", videoID)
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
		ChannelName:    "YouTube Import",
		Level:          level,
		Accent:         accent,
		Category:       category,
		DurationSec:    180,
		LearnerCount:   1,
		Transcript:     defaultStarterTranscript(),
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

func defaultStarterTranscript() []domain.TranscriptLine {
	return []domain.TranscriptLine{
		{
			LineIndex: 0,
			StartSec:  0,
			EndSec:    8,
			TextEN:    "Segment 1 (00:00 - 00:08) — Listen carefully and shadow the speaker's rhythm.",
			Phonetics: "Bật lặp đoạn A-B và nhấn chỉnh phụ đề để đồng bộ câu nói từ video.",
			TextVI:    "Đoạn 1: Nghe kỹ ngữ điệu người bản xứ và đọc đuổi theo nhịp câu.",
		},
		{
			LineIndex: 1,
			StartSec:  8,
			EndSec:    16,
			TextEN:    "Segment 2 (00:08 - 00:16) — Focus on connected speech and intonation.",
			Phonetics: "Chú ý nối âm giữa các từ và nhấn trọng âm tự nhiên.",
			TextVI:    "Đoạn 2: Tập trung nối âm và lên xuống giọng cuối câu.",
		},
		{
			LineIndex: 2,
			StartSec:  16,
			EndSec:    24,
			TextEN:    "Segment 3 (00:16 - 00:24) — Record your voice and compare with the A/B deck.",
			Phonetics: "Thu âm trực tiếp và so sánh sóng âm A/B để chỉnh phát âm.",
			TextVI:    "Đoạn 3: Thu âm giọng của bạn và nghe đối chiếu A/B với video gốc.",
		},
	}
}
