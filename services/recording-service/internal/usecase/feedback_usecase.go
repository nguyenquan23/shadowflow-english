package usecase

import (
	"context"
	"fmt"
	"strings"

	"shadowflow/recording-service/internal/domain"
)

type AddTeacherFeedbackInput struct {
	RecordingID        string
	TeacherName        string
	Rating             int32
	PronunciationScore int32
	Comment            string
	TimestampNotes     []domain.TimestampNote
	Status             string
}

func (u *RecordingUsecase) AddTeacherFeedback(ctx context.Context, input AddTeacherFeedbackInput) (*domain.TeacherFeedback, error) {
	recordingID := strings.TrimSpace(input.RecordingID)
	if recordingID == "" {
		return nil, fmt.Errorf("%w: recording_id is required", domain.ErrInvalidInput)
	}
	comment := strings.TrimSpace(input.Comment)
	if comment == "" {
		return nil, fmt.Errorf("%w: comment is required", domain.ErrInvalidInput)
	}

	rating := clampInt32(input.Rating, 1, 5)
	score := clampInt32(input.PronunciationScore, 0, 100)
	if input.PronunciationScore == 0 {
		score = rating * 19
	}

	teacherName := strings.TrimSpace(input.TeacherName)
	if teacherName == "" {
		teacherName = "Cô Minh Anh"
	}

	status := normalizeFeedbackStatus(input.Status, rating)
	cleanNotes := sanitizeTimestampNotes(input.TimestampNotes)

	fb := &domain.TeacherFeedback{
		RecordingID:        recordingID,
		TeacherName:        teacherName,
		Rating:             rating,
		PronunciationScore: score,
		Comment:            comment,
		TimestampNotes:     cleanNotes,
		Status:             status,
	}

	created, err := u.repo.CreateFeedback(ctx, fb)
	if err != nil {
		return nil, fmt.Errorf("create teacher feedback: %w", err)
	}
	return created, nil
}

func (u *RecordingUsecase) ListTeacherFeedbacks(ctx context.Context, recordingID string) ([]domain.TeacherFeedback, error) {
	recordingID = strings.TrimSpace(recordingID)
	if recordingID == "" {
		return nil, fmt.Errorf("%w: recording_id is required", domain.ErrInvalidInput)
	}
	items, err := u.repo.ListFeedbacks(ctx, recordingID)
	if err != nil {
		return nil, fmt.Errorf("list teacher feedbacks: %w", err)
	}
	return items, nil
}

func (u *RecordingUsecase) DeleteTeacherFeedback(ctx context.Context, id string) error {
	id = strings.TrimSpace(id)
	if id == "" {
		return fmt.Errorf("%w: feedback id is required", domain.ErrInvalidInput)
	}
	if err := u.repo.DeleteFeedback(ctx, id); err != nil {
		return fmt.Errorf("delete teacher feedback: %w", err)
	}
	return nil
}

func normalizeFeedbackStatus(raw string, rating int32) string {
	switch strings.TrimSpace(strings.ToLower(raw)) {
	case "needs_practice", "good", "excellent":
		return strings.TrimSpace(strings.ToLower(raw))
	default:
		if rating >= 5 {
			return "excellent"
		}
		if rating <= 2 {
			return "needs_practice"
		}
		return "good"
	}
}

func sanitizeTimestampNotes(notes []domain.TimestampNote) []domain.TimestampNote {
	clean := make([]domain.TimestampNote, 0, len(notes))
	for _, n := range notes {
		text := strings.TrimSpace(n.Note)
		if text == "" {
			continue
		}
		sec := n.TimeSec
		if sec < 0 {
			sec = 0
		}
		clean = append(clean, domain.TimestampNote{
			TimeSec: sec,
			Word:    strings.TrimSpace(n.Word),
			Note:    text,
		})
	}
	return clean
}

func clampInt32(val, minVal, maxVal int32) int32 {
	if val < minVal {
		return minVal
	}
	if val > maxVal {
		return maxVal
	}
	return val
}
