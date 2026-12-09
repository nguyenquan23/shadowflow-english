package domain

import (
	"context"
	"errors"
	"time"
)

var (
	ErrLessonNotFound    = errors.New("lesson not found")
	ErrInvalidYouTubeURL = errors.New("invalid youtube url")
	ErrInvalidInput      = errors.New("invalid input")
)

type TranscriptLine struct {
	ID        string
	LineIndex int32
	StartSec  float64
	EndSec    float64
	TextEN    string
	Phonetics string
	TextVI    string
}

type Lesson struct {
	ID             string
	Title          string
	Description    string
	YouTubeVideoID string
	YouTubeURL     string
	ChannelName    string
	Level          string
	Accent         string
	Category       string
	DurationSec    int32
	LearnerCount   int32
	SentenceCount  int32
	CreatedAt      time.Time
	Transcript     []TranscriptLine
}

type LessonFilter struct {
	Category string
	Accent   string
	Search   string
}

type LessonRepository interface {
	List(ctx context.Context, filter LessonFilter) ([]Lesson, error)
	GetByID(ctx context.Context, id string) (*Lesson, error)
	CreateWithTranscript(ctx context.Context, lesson *Lesson) (*Lesson, error)
	ReplaceTranscript(ctx context.Context, lessonID string, lines []TranscriptLine) ([]TranscriptLine, error)
}
