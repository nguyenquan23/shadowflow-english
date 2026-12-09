package handler

import (
	"encoding/json"
	"io"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	"shadowflow/api-gateway/internal/client"
	lessonv1 "shadowflow/gen/lesson/v1"
	recordingv1 "shadowflow/gen/recording/v1"
)

type HTTPHandler struct {
	clients *client.ServiceClients
}

func NewHTTPHandler(clients *client.ServiceClients) *HTTPHandler {
	return &HTTPHandler{clients: clients}
}

func (h *HTTPHandler) Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "service": "shadowflow-api-gateway"})
}

func (h *HTTPHandler) ListLessons(w http.ResponseWriter, r *http.Request) {
	resp, err := h.clients.Lesson.ListLessons(r.Context(), &lessonv1.ListLessonsRequest{
		Category: r.URL.Query().Get("category"),
		Accent:   r.URL.Query().Get("accent"),
		Search:   r.URL.Query().Get("search"),
	})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	items := make([]lessonDTO, 0, len(resp.GetLessons()))
	for _, l := range resp.GetLessons() {
		items = append(items, mapLessonDTO(l))
	}
	writeJSON(w, http.StatusOK, map[string]any{"lessons": items})
}

func (h *HTTPHandler) GetLesson(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	resp, err := h.clients.Lesson.GetLesson(r.Context(), &lessonv1.GetLessonRequest{Id: id})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"lesson": mapLessonDTO(resp.GetLesson())})
}

type importYouTubeReq struct {
	YouTubeURL  string `json:"youtubeUrl"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Level       string `json:"level"`
	Accent      string `json:"accent"`
	Category    string `json:"category"`
}

func (h *HTTPHandler) ImportYouTubeLesson(w http.ResponseWriter, r *http.Request) {
	var body importYouTubeReq
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json body"})
		return
	}
	resp, err := h.clients.Lesson.ImportYouTubeLesson(r.Context(), &lessonv1.ImportYouTubeLessonRequest{
		YoutubeUrl:  body.YouTubeURL,
		Title:       body.Title,
		Description: body.Description,
		Level:       body.Level,
		Accent:      body.Accent,
		Category:    body.Category,
	})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"lesson": mapLessonDTO(resp.GetLesson())})
}

type updateTranscriptReq struct {
	Lines []transcriptLineDTO `json:"lines"`
}

func (h *HTTPHandler) UpdateTranscript(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body updateTranscriptReq
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json body"})
		return
	}
	protoLines := make([]*lessonv1.TranscriptLine, 0, len(body.Lines))
	for i, l := range body.Lines {
		protoLines = append(protoLines, &lessonv1.TranscriptLine{
			LineIndex: int32(i),
			StartSec:  l.StartSec,
			EndSec:    l.EndSec,
			TextEn:    l.TextEN,
			Phonetics: l.Phonetics,
			TextVi:    l.TextVI,
		})
	}
	resp, err := h.clients.Lesson.UpdateTranscript(r.Context(), &lessonv1.UpdateTranscriptRequest{
		LessonId: id,
		Lines:    protoLines,
	})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	out := make([]transcriptLineDTO, 0, len(resp.GetLines()))
	for _, l := range resp.GetLines() {
		out = append(out, mapTranscriptDTO(l))
	}
	writeJSON(w, http.StatusOK, map[string]any{"lines": out})
}

func (h *HTTPHandler) ListRecordings(w http.ResponseWriter, r *http.Request) {
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	resp, err := h.clients.Recording.ListRecordings(r.Context(), &recordingv1.ListRecordingsRequest{
		LessonId: r.URL.Query().Get("lessonId"),
		Limit:    int32(limit),
	})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	items := make([]recordingDTO, 0, len(resp.GetRecordings()))
	for _, rec := range resp.GetRecordings() {
		items = append(items, mapRecordingDTO(rec))
	}
	writeJSON(w, http.StatusOK, map[string]any{"recordings": items})
}

func (h *HTTPHandler) SaveRecording(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(32 << 20); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid multipart form"})
		return
	}

	var audioBytes []byte
	mimeType := r.FormValue("mimeType")
	file, header, err := r.FormFile("audio")
	if err == nil {
		defer file.Close()
		audioBytes, err = io.ReadAll(file)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "failed to read audio file"})
			return
		}
		if mimeType == "" && header != nil {
			mimeType = header.Header.Get("Content-Type")
		}
	}

	var peaks []float32
	if rawPeaks := r.FormValue("waveformPeaks"); rawPeaks != "" {
		_ = json.Unmarshal([]byte(rawPeaks), &peaks)
	}

	resp, err := h.clients.Recording.SaveRecording(r.Context(), &recordingv1.SaveRecordingRequest{
		LessonId:         r.FormValue("lessonId"),
		LessonTitle:      r.FormValue("lessonTitle"),
		Accent:           r.FormValue("accent"),
		LineIndex:        parseInt32(r.FormValue("lineIndex")),
		TotalLines:       parseInt32(r.FormValue("totalLines")),
		DurationMs:       parseInt32(r.FormValue("durationMs")),
		TargetDurationMs: parseInt32(r.FormValue("targetDurationMs")),
		MimeType:         mimeType,
		AudioData:        audioBytes,
		WaveformPeaks:    peaks,
	})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"recording": mapRecordingDTO(resp.GetRecording())})
}

func (h *HTTPHandler) GetRecordingAudio(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	resp, err := h.clients.Recording.GetRecordingAudio(r.Context(), &recordingv1.GetRecordingAudioRequest{Id: id})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	ct := resp.GetMimeType()
	if ct == "" {
		ct = "audio/webm"
	}
	w.Header().Set("Content-Type", ct)
	w.Header().Set("Cache-Control", "public, max-age=3600")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(resp.GetAudioData())
}

func (h *HTTPHandler) DeleteRecording(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if _, err := h.clients.Recording.DeleteRecording(r.Context(), &recordingv1.DeleteRecordingRequest{Id: id}); err != nil {
		writeGRPCError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

func (h *HTTPHandler) ListTeacherFeedbacks(w http.ResponseWriter, r *http.Request) {
	recordingID := chi.URLParam(r, "id")
	resp, err := h.clients.Recording.ListTeacherFeedbacks(r.Context(), &recordingv1.ListTeacherFeedbacksRequest{
		RecordingId: recordingID,
	})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	items := make([]teacherFeedbackDTO, 0, len(resp.GetFeedbacks()))
	for _, fb := range resp.GetFeedbacks() {
		items = append(items, mapTeacherFeedbackDTO(fb))
	}
	writeJSON(w, http.StatusOK, map[string]any{"feedbacks": items})
}

type addTeacherFeedbackReq struct {
	TeacherName        string             `json:"teacherName"`
	Rating             int32              `json:"rating"`
	PronunciationScore int32              `json:"pronunciationScore"`
	Comment            string             `json:"comment"`
	TimestampNotes     []timestampNoteDTO `json:"timestampNotes"`
	Status             string             `json:"status"`
}

func (h *HTTPHandler) AddTeacherFeedback(w http.ResponseWriter, r *http.Request) {
	recordingID := chi.URLParam(r, "id")
	var body addTeacherFeedbackReq
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json body"})
		return
	}
	protoNotes := make([]*recordingv1.TimestampNote, 0, len(body.TimestampNotes))
	for _, n := range body.TimestampNotes {
		protoNotes = append(protoNotes, &recordingv1.TimestampNote{
			TimeSec: n.TimeSec,
			Word:    n.Word,
			Note:    n.Note,
		})
	}
	resp, err := h.clients.Recording.AddTeacherFeedback(r.Context(), &recordingv1.AddTeacherFeedbackRequest{
		RecordingId:        recordingID,
		TeacherName:        body.TeacherName,
		Rating:             body.Rating,
		PronunciationScore: body.PronunciationScore,
		Comment:            body.Comment,
		TimestampNotes:     protoNotes,
		Status:             body.Status,
	})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"feedback": mapTeacherFeedbackDTO(resp.GetFeedback())})
}

func (h *HTTPHandler) DeleteTeacherFeedback(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "feedbackId")
	if _, err := h.clients.Recording.DeleteTeacherFeedback(r.Context(), &recordingv1.DeleteTeacherFeedbackRequest{Id: id}); err != nil {
		writeGRPCError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

func (h *HTTPHandler) GetUserStats(w http.ResponseWriter, r *http.Request) {
	resp, err := h.clients.Recording.GetUserStats(r.Context(), &recordingv1.GetUserStatsRequest{})
	if err != nil {
		writeGRPCError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"stats": map[string]any{
			"streakDays":        resp.GetStreakDays(),
			"totalRecordings":   resp.GetTotalRecordings(),
			"todayRecordings":   resp.GetTodayRecordings(),
			"avgMatchScore":     resp.GetAvgMatchScore(),
			"weeklyMinutes":     resp.GetWeeklyMinutes(),
			"weeklyGoalMinutes": resp.GetWeeklyGoalMinutes(),
			"todayMinutes":      resp.GetTodayMinutes(),
			"dailyGoalMinutes":  resp.GetDailyGoalMinutes(),
			"weekActivity":      resp.GetWeekActivity(),
		},
	})
}

// --- Clean JSON DTOs & Mappers ---

type transcriptLineDTO struct {
	ID        string  `json:"id"`
	LineIndex int32   `json:"lineIndex"`
	StartSec  float64 `json:"startSec"`
	EndSec    float64 `json:"endSec"`
	TextEN    string  `json:"textEn"`
	Phonetics string  `json:"phonetics"`
	TextVI    string  `json:"textVi"`
}

type lessonDTO struct {
	ID             string              `json:"id"`
	Title          string              `json:"title"`
	Description    string              `json:"description"`
	YouTubeVideoID string              `json:"youtubeVideoId"`
	YouTubeURL     string              `json:"youtubeUrl"`
	ChannelName    string              `json:"channelName"`
	Level          string              `json:"level"`
	Accent         string              `json:"accent"`
	Category       string              `json:"category"`
	DurationSec    int32               `json:"durationSec"`
	LearnerCount   int32               `json:"learnerCount"`
	SentenceCount  int32               `json:"sentenceCount"`
	CreatedAt      string              `json:"createdAt"`
	Transcript     []transcriptLineDTO `json:"transcript"`
}

type recordingDTO struct {
	ID              string    `json:"id"`
	LessonID        string    `json:"lessonId"`
	LessonTitle     string    `json:"lessonTitle"`
	Accent          string    `json:"accent"`
	TakeNumber      int32     `json:"takeNumber"`
	LineIndex       int32     `json:"lineIndex"`
	TotalLines      int32     `json:"totalLines"`
	DurationMS      int32     `json:"durationMs"`
	MimeType        string    `json:"mimeType"`
	OverallScore    int32     `json:"overallScore"`
	TimingScore     int32     `json:"timingScore"`
	IntonationScore int32     `json:"intonationScore"`
	ClarityScore    int32     `json:"clarityScore"`
	WaveformPeaks   []float32 `json:"waveformPeaks"`
	CoachingNote    string    `json:"coachingNote"`
	CreatedAt       string    `json:"createdAt"`
	HasAudio        bool      `json:"hasAudio"`
	FeedbackCount   int32     `json:"feedbackCount"`
	ReviewStatus    string    `json:"reviewStatus"`
}

type timestampNoteDTO struct {
	TimeSec float64 `json:"timeSec"`
	Word    string  `json:"word"`
	Note    string  `json:"note"`
}

type teacherFeedbackDTO struct {
	ID                 string             `json:"id"`
	RecordingID        string             `json:"recordingId"`
	TeacherName        string             `json:"teacherName"`
	Rating             int32              `json:"rating"`
	PronunciationScore int32              `json:"pronunciationScore"`
	Comment            string             `json:"comment"`
	TimestampNotes     []timestampNoteDTO `json:"timestampNotes"`
	Status             string             `json:"status"`
	CreatedAt          string             `json:"createdAt"`
}

func mapLessonDTO(l *lessonv1.Lesson) lessonDTO {
	lines := make([]transcriptLineDTO, 0, len(l.GetTranscript()))
	for _, t := range l.GetTranscript() {
		lines = append(lines, mapTranscriptDTO(t))
	}
	return lessonDTO{
		ID:             l.GetId(),
		Title:          l.GetTitle(),
		Description:    l.GetDescription(),
		YouTubeVideoID: l.GetYoutubeVideoId(),
		YouTubeURL:     l.GetYoutubeUrl(),
		ChannelName:    l.GetChannelName(),
		Level:          l.GetLevel(),
		Accent:         l.GetAccent(),
		Category:       l.GetCategory(),
		DurationSec:    l.GetDurationSec(),
		LearnerCount:   l.GetLearnerCount(),
		SentenceCount:  l.GetSentenceCount(),
		CreatedAt:      l.GetCreatedAt(),
		Transcript:     lines,
	}
}

func mapTranscriptDTO(t *lessonv1.TranscriptLine) transcriptLineDTO {
	return transcriptLineDTO{
		ID:        t.GetId(),
		LineIndex: t.GetLineIndex(),
		StartSec:  t.GetStartSec(),
		EndSec:    t.GetEndSec(),
		TextEN:    t.GetTextEn(),
		Phonetics: t.GetPhonetics(),
		TextVI:    t.GetTextVi(),
	}
}

func mapRecordingDTO(r *recordingv1.Recording) recordingDTO {
	peaks := r.GetWaveformPeaks()
	if peaks == nil {
		peaks = []float32{}
	}
	return recordingDTO{
		ID:              r.GetId(),
		LessonID:        r.GetLessonId(),
		LessonTitle:     r.GetLessonTitle(),
		Accent:          r.GetAccent(),
		TakeNumber:      r.GetTakeNumber(),
		LineIndex:       r.GetLineIndex(),
		TotalLines:      r.GetTotalLines(),
		DurationMS:      r.GetDurationMs(),
		MimeType:        r.GetMimeType(),
		OverallScore:    r.GetOverallScore(),
		TimingScore:     r.GetTimingScore(),
		IntonationScore: r.GetIntonationScore(),
		ClarityScore:    r.GetClarityScore(),
		WaveformPeaks:   peaks,
		CoachingNote:    r.GetCoachingNote(),
		CreatedAt:       r.GetCreatedAt(),
		HasAudio:        r.GetHasAudio(),
		FeedbackCount:   r.GetFeedbackCount(),
		ReviewStatus:    r.GetReviewStatus(),
	}
}

func mapTeacherFeedbackDTO(fb *recordingv1.TeacherFeedback) teacherFeedbackDTO {
	notes := make([]timestampNoteDTO, 0, len(fb.GetTimestampNotes()))
	for _, n := range fb.GetTimestampNotes() {
		notes = append(notes, timestampNoteDTO{
			TimeSec: n.GetTimeSec(),
			Word:    n.GetWord(),
			Note:    n.GetNote(),
		})
	}
	return teacherFeedbackDTO{
		ID:                 fb.GetId(),
		RecordingID:        fb.GetRecordingId(),
		TeacherName:        fb.GetTeacherName(),
		Rating:             fb.GetRating(),
		PronunciationScore: fb.GetPronunciationScore(),
		Comment:            fb.GetComment(),
		TimestampNotes:     notes,
		Status:             fb.GetStatus(),
		CreatedAt:          fb.GetCreatedAt(),
	}
}

func parseInt32(val string) int32 {
	n, _ := strconv.Atoi(val)
	return int32(n)
}

func writeJSON(w http.ResponseWriter, statusCode int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(statusCode)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeGRPCError(w http.ResponseWriter, err error) {
	st, ok := status.FromError(err)
	if !ok {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	httpCode := http.StatusInternalServerError
	switch st.Code() {
	case codes.InvalidArgument:
		httpCode = http.StatusBadRequest
	case codes.NotFound:
		httpCode = http.StatusNotFound
	case codes.Unavailable:
		httpCode = http.StatusServiceUnavailable
	}
	writeJSON(w, httpCode, map[string]string{"error": st.Message()})
}
