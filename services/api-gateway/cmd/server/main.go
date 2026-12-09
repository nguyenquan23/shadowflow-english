package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"

	"shadowflow/api-gateway/internal/client"
	"shadowflow/api-gateway/internal/handler"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	slog.SetDefault(logger)

	// Render injects PORT automatically; fallback to HTTP_PORT or 8080.
	port := getEnv("PORT", getEnv("HTTP_PORT", "8080"))
	lessonAddr := getEnv("LESSON_GRPC_ADDR", "127.0.0.1:50051")
	recordingAddr := getEnv("RECORDING_GRPC_ADDR", "127.0.0.1:50052")
	allowedOrigins := parseOrigins(getEnv("CORS_ORIGINS", getEnv("CORS_ORIGIN", "http://localhost:3000")))
	allowNetlifyPreviews := getEnv("ALLOW_NETLIFY_PREVIEWS", "true") == "true"

	clients, err := client.DialAll(lessonAddr, recordingAddr)
	if err != nil {
		logger.Error("failed to connect gRPC services", "error", err)
		os.Exit(1)
	}
	defer clients.Close()

	h := handler.NewHTTPHandler(clients)

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(30 * time.Second))
	r.Use(cors.Handler(cors.Options{
		AllowOriginFunc: func(_ *http.Request, origin string) bool {
			for _, allowed := range allowedOrigins {
				if allowed == "*" || strings.EqualFold(allowed, origin) {
					return true
				}
			}
			if allowNetlifyPreviews && strings.HasSuffix(strings.ToLower(origin), ".netlify.app") {
				return true
			}
			return false
		},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		ExposedHeaders:   []string{"Content-Disposition"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	r.Get("/health", h.Health)
	r.Route("/api/v1", func(api chi.Router) {
		api.Get("/lessons", h.ListLessons)
		api.Post("/lessons/youtube", h.ImportYouTubeLesson)
		api.Get("/lessons/{id}", h.GetLesson)
		api.Put("/lessons/{id}/transcript", h.UpdateTranscript)

		api.Get("/recordings", h.ListRecordings)
		api.Post("/recordings", h.SaveRecording)
		api.Get("/recordings/{id}/audio", h.GetRecordingAudio)
		api.Delete("/recordings/{id}", h.DeleteRecording)
		api.Get("/recordings/{id}/feedbacks", h.ListTeacherFeedbacks)
		api.Post("/recordings/{id}/feedbacks", h.AddTeacherFeedback)
		api.Delete("/feedbacks/{feedbackId}", h.DeleteTeacherFeedback)

		api.Get("/stats", h.GetUserStats)
	})

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	go func() {
		<-ctx.Done()
		logger.Info("shutting down api-gateway")
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdownCtx)
	}()

	logger.Info("api-gateway listening", "port", port, "lessonAddr", lessonAddr, "recordingAddr", recordingAddr)
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		logger.Error("http server error", "error", err)
		os.Exit(1)
	}
}

func parseOrigins(raw string) []string {
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts)+2)
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	out = append(out, "http://localhost:3000", "http://127.0.0.1:3000")
	return out
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
