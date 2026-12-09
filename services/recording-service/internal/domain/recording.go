package domain

import (
	"context"
	"errors"
	"time"
)

var (
	ErrRecordingNotFound = errors.New("recording not found")
	ErrAudioNotFound     = errors.New("recording audio not found")
	ErrInvalidInput      = errors.New("invalid recording input")
)

type Recording struct {
	ID              string
	LessonID        string
	LessonTitle     string
	Accent          string
	TakeNumber      int32
	LineIndex       int32
	TotalLines      int32
	DurationMS      int32
	MimeType        string
	AudioPath       string
	OverallScore    int32
	TimingScore     int32
	IntonationScore int32
	ClarityScore    int32
	WaveformPeaks   []float32
	CoachingNote    string
	CreatedAt       time.Time
}

type UserStats struct {
	StreakDays        int32
	TotalRecordings   int32
	TodayRecordings   int32
	AvgMatchScore     int32
	WeeklyMinutes     int32
	WeeklyGoalMinutes int32
	TodayMinutes      int32
	DailyGoalMinutes  int32
	WeekActivity      []bool
}

type RecordingRepository interface {
	NextTakeNumber(ctx context.Context, lessonID string) (int32, error)
	Create(ctx context.Context, rec *Recording) (*Recording, error)
	List(ctx context.Context, lessonID string, limit int32) ([]Recording, error)
	GetByID(ctx context.Context, id string) (*Recording, error)
	Delete(ctx context.Context, id string) error
	RecordPracticeMinute(ctx context.Context, minutes int32) error
	GetUserStats(ctx context.Context) (*UserStats, error)
}

type AudioStorage interface {
	Save(ctx context.Context, fileID string, mimeType string, data []byte) (string, error)
	Load(ctx context.Context, path string) ([]byte, error)
	Delete(ctx context.Context, path string) error
}
