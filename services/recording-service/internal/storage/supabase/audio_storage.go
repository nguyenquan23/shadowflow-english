package supabasestorage

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

// SupabaseAudioStorage persists shadowing recordings in a private Supabase Storage bucket.
type SupabaseAudioStorage struct {
	baseURL        string
	serviceRoleKey string
	bucket         string
	httpClient     *http.Client
}

func NewSupabaseAudioStorage(supabaseURL, serviceRoleKey, bucket string) *SupabaseAudioStorage {
	if bucket == "" {
		bucket = "recordings"
	}
	return &SupabaseAudioStorage{
		baseURL:        strings.TrimRight(supabaseURL, "/"),
		serviceRoleKey: serviceRoleKey,
		bucket:         bucket,
		httpClient:     &http.Client{Timeout: 30 * time.Second},
	}
}

func (s *SupabaseAudioStorage) Save(ctx context.Context, fileID, mimeType string, data []byte) (string, error) {
	ext := extensionForMime(mimeType)
	objectPath := fileID + ext
	endpoint := fmt.Sprintf("%s/storage/v1/object/%s/%s", s.baseURL, s.bucket, objectPath)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(data))
	if err != nil {
		return "", fmt.Errorf("create upload request: %w", err)
	}
	s.setAuthHeaders(req)
	req.Header.Set("Content-Type", cleanMimeType(mimeType))
	req.Header.Set("x-upsert", "true")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("upload audio to supabase storage: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 1024))
		return "", fmt.Errorf("supabase storage upload failed (%d): %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}
	return objectPath, nil
}

func (s *SupabaseAudioStorage) Load(ctx context.Context, objectPath string) ([]byte, error) {
	endpoint := fmt.Sprintf("%s/storage/v1/object/%s/%s", s.baseURL, s.bucket, strings.TrimLeft(objectPath, "/"))
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, fmt.Errorf("create download request: %w", err)
	}
	s.setAuthHeaders(req)

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("download audio from supabase storage: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("supabase storage download failed (%d)", resp.StatusCode)
	}
	return io.ReadAll(resp.Body)
}

func (s *SupabaseAudioStorage) Delete(ctx context.Context, objectPath string) error {
	endpoint := fmt.Sprintf("%s/storage/v1/object/%s/%s", s.baseURL, s.bucket, strings.TrimLeft(objectPath, "/"))
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, endpoint, nil)
	if err != nil {
		return fmt.Errorf("create delete request: %w", err)
	}
	s.setAuthHeaders(req)

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("delete audio from supabase storage: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 && resp.StatusCode != http.StatusNotFound {
		return fmt.Errorf("supabase storage delete failed (%d)", resp.StatusCode)
	}
	return nil
}

func (s *SupabaseAudioStorage) setAuthHeaders(req *http.Request) {
	req.Header.Set("Authorization", "Bearer "+s.serviceRoleKey)
	req.Header.Set("apikey", s.serviceRoleKey)
}

func extensionForMime(mimeType string) string {
	switch {
	case strings.Contains(mimeType, "mp4"):
		return ".m4a"
	case strings.Contains(mimeType, "ogg"):
		return ".ogg"
	case strings.Contains(mimeType, "wav"):
		return ".wav"
	default:
		return ".webm"
	}
}

func cleanMimeType(mimeType string) string {
	base := strings.TrimSpace(strings.Split(mimeType, ";")[0])
	if base == "" {
		return "audio/webm"
	}
	return base
}
