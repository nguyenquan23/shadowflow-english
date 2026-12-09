package grpctransport

import (
	"context"
	"errors"
	"time"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	recordingv1 "shadowflow/gen/recording/v1"
	"shadowflow/recording-service/internal/domain"
	"shadowflow/recording-service/internal/usecase"
)

type Server struct {
	recordingv1.UnimplementedRecordingServiceServer
	uc *usecase.RecordingUsecase
}

func NewServer(uc *usecase.RecordingUsecase) *Server {
	return &Server{uc: uc}
}

func (s *Server) SaveRecording(ctx context.Context, req *recordingv1.SaveRecordingRequest) (*recordingv1.SaveRecordingResponse, error) {
	rec, err := s.uc.SaveRecording(ctx, usecase.SaveRecordingInput{
		LessonID:         req.GetLessonId(),
		LessonTitle:      req.GetLessonTitle(),
		Accent:           req.GetAccent(),
		LineIndex:        req.GetLineIndex(),
		TotalLines:       req.GetTotalLines(),
		DurationMS:       req.GetDurationMs(),
		TargetDurationMS: req.GetTargetDurationMs(),
		MimeType:         req.GetMimeType(),
		AudioData:        req.GetAudioData(),
		WaveformPeaks:    req.GetWaveformPeaks(),
	})
	if err != nil {
		return nil, mapError(err)
	}
	return &recordingv1.SaveRecordingResponse{Recording: toProtoRecording(rec)}, nil
}

func (s *Server) ListRecordings(ctx context.Context, req *recordingv1.ListRecordingsRequest) (*recordingv1.ListRecordingsResponse, error) {
	recs, err := s.uc.ListRecordings(ctx, req.GetLessonId(), req.GetLimit())
	if err != nil {
		return nil, mapError(err)
	}
	out := make([]*recordingv1.Recording, 0, len(recs))
	for i := range recs {
		out = append(out, toProtoRecording(&recs[i]))
	}
	return &recordingv1.ListRecordingsResponse{Recordings: out}, nil
}

func (s *Server) GetRecordingAudio(ctx context.Context, req *recordingv1.GetRecordingAudioRequest) (*recordingv1.GetRecordingAudioResponse, error) {
	data, mimeType, err := s.uc.GetRecordingAudio(ctx, req.GetId())
	if err != nil {
		return nil, mapError(err)
	}
	return &recordingv1.GetRecordingAudioResponse{
		AudioData: data,
		MimeType:  mimeType,
	}, nil
}

func (s *Server) DeleteRecording(ctx context.Context, req *recordingv1.DeleteRecordingRequest) (*recordingv1.DeleteRecordingResponse, error) {
	if err := s.uc.DeleteRecording(ctx, req.GetId()); err != nil {
		return nil, mapError(err)
	}
	return &recordingv1.DeleteRecordingResponse{Deleted: true}, nil
}

func (s *Server) GetUserStats(ctx context.Context, _ *recordingv1.GetUserStatsRequest) (*recordingv1.GetUserStatsResponse, error) {
	stats, err := s.uc.GetUserStats(ctx)
	if err != nil {
		return nil, mapError(err)
	}
	return &recordingv1.GetUserStatsResponse{
		StreakDays:        stats.StreakDays,
		TotalRecordings:   stats.TotalRecordings,
		TodayRecordings:   stats.TodayRecordings,
		AvgMatchScore:     stats.AvgMatchScore,
		WeeklyMinutes:     stats.WeeklyMinutes,
		WeeklyGoalMinutes: stats.WeeklyGoalMinutes,
		TodayMinutes:      stats.TodayMinutes,
		DailyGoalMinutes:  stats.DailyGoalMinutes,
		WeekActivity:      stats.WeekActivity,
	}, nil
}

func toProtoRecording(r *domain.Recording) *recordingv1.Recording {
	return &recordingv1.Recording{
		Id:              r.ID,
		LessonId:        r.LessonID,
		LessonTitle:     r.LessonTitle,
		Accent:          r.Accent,
		TakeNumber:      r.TakeNumber,
		LineIndex:       r.LineIndex,
		TotalLines:      r.TotalLines,
		DurationMs:      r.DurationMS,
		MimeType:        r.MimeType,
		OverallScore:    r.OverallScore,
		TimingScore:     r.TimingScore,
		IntonationScore: r.IntonationScore,
		ClarityScore:    r.ClarityScore,
		WaveformPeaks:   r.WaveformPeaks,
		CoachingNote:    r.CoachingNote,
		CreatedAt:       r.CreatedAt.Format(time.RFC3339),
		HasAudio:        r.AudioPath != "",
	}
}

func mapError(err error) error {
	switch {
	case errors.Is(err, domain.ErrRecordingNotFound), errors.Is(err, domain.ErrAudioNotFound):
		return status.Error(codes.NotFound, err.Error())
	case errors.Is(err, domain.ErrInvalidInput):
		return status.Error(codes.InvalidArgument, err.Error())
	default:
		return status.Error(codes.Internal, "internal recording service error")
	}
}
