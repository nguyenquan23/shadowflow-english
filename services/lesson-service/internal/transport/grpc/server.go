package grpctransport

import (
	"context"
	"errors"
	"time"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	lessonv1 "shadowflow/gen/lesson/v1"
	"shadowflow/lesson-service/internal/domain"
	"shadowflow/lesson-service/internal/usecase"
)

type Server struct {
	lessonv1.UnimplementedLessonServiceServer
	uc *usecase.LessonUsecase
}

func NewServer(uc *usecase.LessonUsecase) *Server {
	return &Server{uc: uc}
}

func (s *Server) ListLessons(ctx context.Context, req *lessonv1.ListLessonsRequest) (*lessonv1.ListLessonsResponse, error) {
	lessons, err := s.uc.ListLessons(ctx, domain.LessonFilter{
		Category: req.GetCategory(),
		Accent:   req.GetAccent(),
		Search:   req.GetSearch(),
	})
	if err != nil {
		return nil, mapError(err)
	}

	resp := &lessonv1.ListLessonsResponse{
		Lessons: make([]*lessonv1.Lesson, 0, len(lessons)),
	}
	for i := range lessons {
		resp.Lessons = append(resp.Lessons, toProtoLesson(&lessons[i]))
	}
	return resp, nil
}

func (s *Server) GetLesson(ctx context.Context, req *lessonv1.GetLessonRequest) (*lessonv1.GetLessonResponse, error) {
	lesson, err := s.uc.GetLesson(ctx, req.GetId())
	if err != nil {
		return nil, mapError(err)
	}
	return &lessonv1.GetLessonResponse{Lesson: toProtoLesson(lesson)}, nil
}

func (s *Server) ImportYouTubeLesson(ctx context.Context, req *lessonv1.ImportYouTubeLessonRequest) (*lessonv1.ImportYouTubeLessonResponse, error) {
	lesson, err := s.uc.ImportYouTubeLesson(ctx, usecase.ImportYouTubeInput{
		YouTubeURL:  req.GetYoutubeUrl(),
		Title:       req.GetTitle(),
		Description: req.GetDescription(),
		Level:       req.GetLevel(),
		Accent:      req.GetAccent(),
		Category:    req.GetCategory(),
	})
	if err != nil {
		return nil, mapError(err)
	}
	return &lessonv1.ImportYouTubeLessonResponse{Lesson: toProtoLesson(lesson)}, nil
}

func (s *Server) UpdateTranscript(ctx context.Context, req *lessonv1.UpdateTranscriptRequest) (*lessonv1.UpdateTranscriptResponse, error) {
	lines := make([]domain.TranscriptLine, 0, len(req.GetLines()))
	for _, l := range req.GetLines() {
		lines = append(lines, domain.TranscriptLine{
			LineIndex: l.GetLineIndex(),
			StartSec:  l.GetStartSec(),
			EndSec:    l.GetEndSec(),
			TextEN:    l.GetTextEn(),
			Phonetics: l.GetPhonetics(),
			TextVI:    l.GetTextVi(),
		})
	}
	updated, err := s.uc.UpdateTranscript(ctx, req.GetLessonId(), lines)
	if err != nil {
		return nil, mapError(err)
	}

	protoLines := make([]*lessonv1.TranscriptLine, 0, len(updated))
	for i := range updated {
		protoLines = append(protoLines, toProtoTranscriptLine(&updated[i]))
	}
	return &lessonv1.UpdateTranscriptResponse{Lines: protoLines}, nil
}

func toProtoLesson(l *domain.Lesson) *lessonv1.Lesson {
	out := &lessonv1.Lesson{
		Id:             l.ID,
		Title:          l.Title,
		Description:    l.Description,
		YoutubeVideoId: l.YouTubeVideoID,
		YoutubeUrl:     l.YouTubeURL,
		ChannelName:    l.ChannelName,
		Level:          l.Level,
		Accent:         l.Accent,
		Category:       l.Category,
		DurationSec:    l.DurationSec,
		LearnerCount:   l.LearnerCount,
		SentenceCount:  l.SentenceCount,
		CreatedAt:      l.CreatedAt.Format(time.RFC3339),
		Transcript:     make([]*lessonv1.TranscriptLine, 0, len(l.Transcript)),
	}
	for i := range l.Transcript {
		out.Transcript = append(out.Transcript, toProtoTranscriptLine(&l.Transcript[i]))
	}
	return out
}

func toProtoTranscriptLine(t *domain.TranscriptLine) *lessonv1.TranscriptLine {
	return &lessonv1.TranscriptLine{
		Id:        t.ID,
		LineIndex: t.LineIndex,
		StartSec:  t.StartSec,
		EndSec:    t.EndSec,
		TextEn:    t.TextEN,
		Phonetics: t.Phonetics,
		TextVi:    t.TextVI,
	}
}

func mapError(err error) error {
	switch {
	case errors.Is(err, domain.ErrLessonNotFound):
		return status.Error(codes.NotFound, err.Error())
	case errors.Is(err, domain.ErrInvalidYouTubeURL), errors.Is(err, domain.ErrInvalidInput):
		return status.Error(codes.InvalidArgument, err.Error())
	default:
		return status.Error(codes.Internal, "internal lesson service error")
	}
}
