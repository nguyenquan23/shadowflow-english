package usecase

import (
	"context"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"shadowflow/recording-service/internal/domain"
)

type RecordingUsecase struct {
	repo    domain.RecordingRepository
	storage domain.AudioStorage
}

func NewRecordingUsecase(repo domain.RecordingRepository, storage domain.AudioStorage) *RecordingUsecase {
	return &RecordingUsecase{repo: repo, storage: storage}
}

type SaveRecordingInput struct {
	LessonID         string
	LessonTitle      string
	Accent           string
	LineIndex        int32
	TotalLines       int32
	DurationMS       int32
	TargetDurationMS int32
	MimeType         string
	AudioData        []byte
	WaveformPeaks    []float32
}

func (u *RecordingUsecase) SaveRecording(ctx context.Context, input SaveRecordingInput) (*domain.Recording, error) {
	lessonID := strings.TrimSpace(input.LessonID)
	if lessonID == "" {
		return nil, fmt.Errorf("%w: lesson_id is required", domain.ErrInvalidInput)
	}
	if input.DurationMS <= 0 {
		input.DurationMS = 3000
	}
	mimeType := strings.TrimSpace(input.MimeType)
	if mimeType == "" {
		mimeType = "audio/webm"
	}

	takeNumber, err := u.repo.NextTakeNumber(ctx, lessonID)
	if err != nil {
		return nil, fmt.Errorf("compute next take number: %w", err)
	}

	var audioPath string
	if len(input.AudioData) > 0 {
		fileID := uuid.NewString()
		audioPath, err = u.storage.Save(ctx, fileID, mimeType, input.AudioData)
		if err != nil {
			return nil, fmt.Errorf("save audio blob: %w", err)
		}
	}

	peaks := normalizePeaks(input.WaveformPeaks)
	scores := EvaluateShadowing(input.DurationMS, input.TargetDurationMS, peaks)

	lessonTitle := strings.TrimSpace(input.LessonTitle)
	if lessonTitle == "" {
		lessonTitle = "YouTube Shadowing Session"
	}
	accent := strings.TrimSpace(input.Accent)
	if accent == "" {
		accent = "US Accent"
	}

	rec := &domain.Recording{
		LessonID:        lessonID,
		LessonTitle:     lessonTitle,
		Accent:          accent,
		TakeNumber:      takeNumber,
		LineIndex:       input.LineIndex,
		TotalLines:      maxInt32(input.TotalLines, 1),
		DurationMS:      input.DurationMS,
		MimeType:        mimeType,
		AudioPath:       audioPath,
		OverallScore:    scores.Overall,
		TimingScore:     scores.Timing,
		IntonationScore: scores.Intonation,
		ClarityScore:    scores.Clarity,
		WaveformPeaks:   peaks,
		CoachingNote:    scores.Note,
	}

	saved, err := u.repo.Create(ctx, rec)
	if err != nil {
		if audioPath != "" {
			_ = u.storage.Delete(ctx, audioPath)
		}
		return nil, fmt.Errorf("persist recording: %w", err)
	}

	// Increment daily practice log (minimum 1 minute credit per take)
	mins := maxInt32(input.DurationMS/60000, 1)
	_ = u.repo.RecordPracticeMinute(ctx, mins)

	return saved, nil
}

func (u *RecordingUsecase) ListRecordings(ctx context.Context, lessonID string, limit int32) ([]domain.Recording, error) {
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	recs, err := u.repo.List(ctx, strings.TrimSpace(lessonID), limit)
	if err != nil {
		return nil, fmt.Errorf("list recordings: %w", err)
	}
	return recs, nil
}

func (u *RecordingUsecase) GetRecordingAudio(ctx context.Context, id string) ([]byte, string, error) {
	rec, err := u.repo.GetByID(ctx, strings.TrimSpace(id))
	if err != nil {
		return nil, "", err
	}
	if rec.AudioPath == "" {
		return nil, "", domain.ErrAudioNotFound
	}
	data, err := u.storage.Load(ctx, rec.AudioPath)
	if err != nil {
		return nil, "", fmt.Errorf("load recording audio: %w", err)
	}
	return data, rec.MimeType, nil
}

func (u *RecordingUsecase) DeleteRecording(ctx context.Context, id string) error {
	id = strings.TrimSpace(id)
	rec, err := u.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := u.repo.Delete(ctx, id); err != nil {
		return fmt.Errorf("delete recording row: %w", err)
	}
	if rec.AudioPath != "" {
		_ = u.storage.Delete(ctx, rec.AudioPath)
	}
	return nil
}

func (u *RecordingUsecase) GetUserStats(ctx context.Context) (*domain.UserStats, error) {
	stats, err := u.repo.GetUserStats(ctx)
	if err != nil {
		return nil, fmt.Errorf("get user stats: %w", err)
	}
	return stats, nil
}

func normalizePeaks(peaks []float32) []float32 {
	if len(peaks) == 0 {
		return []float32{0.2, 0.45, 0.72, 0.54, 0.32, 0.68, 0.88, 0.6, 0.42, 0.7, 0.8, 0.5, 0.36, 0.62, 0.74, 0.35}
	}
	out := make([]float32, len(peaks))
	for i, p := range peaks {
		if p < 0.05 {
			p = 0.05
		} else if p > 1.0 {
			p = 1.0
		}
		out[i] = p
	}
	return out
}

func maxInt32(a, b int32) int32 {
	if a > b {
		return a
	}
	return b
}
