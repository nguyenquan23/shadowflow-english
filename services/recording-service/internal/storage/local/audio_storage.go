package local

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

type LocalAudioStorage struct {
	baseDir string
}

func NewLocalAudioStorage(baseDir string) (*LocalAudioStorage, error) {
	if err := os.MkdirAll(baseDir, 0o755); err != nil {
		return nil, fmt.Errorf("create audio storage dir: %w", err)
	}
	return &LocalAudioStorage{baseDir: baseDir}, nil
}

func (s *LocalAudioStorage) Save(_ context.Context, fileID, mimeType string, data []byte) (string, error) {
	ext := ".webm"
	if strings.Contains(mimeType, "mp4") {
		ext = ".m4a"
	} else if strings.Contains(mimeType, "ogg") {
		ext = ".ogg"
	} else if strings.Contains(mimeType, "wav") {
		ext = ".wav"
	}

	filename := fileID + ext
	fullPath := filepath.Join(s.baseDir, filename)
	if err := os.WriteFile(fullPath, data, 0o644); err != nil {
		return "", fmt.Errorf("write audio file: %w", err)
	}
	return filename, nil
}

func (s *LocalAudioStorage) Load(_ context.Context, relPath string) ([]byte, error) {
	clean := filepath.Base(relPath)
	fullPath := filepath.Join(s.baseDir, clean)
	data, err := os.ReadFile(fullPath)
	if err != nil {
		return nil, fmt.Errorf("read audio file: %w", err)
	}
	return data, nil
}

func (s *LocalAudioStorage) Delete(_ context.Context, relPath string) error {
	clean := filepath.Base(relPath)
	fullPath := filepath.Join(s.baseDir, clean)
	if err := os.Remove(fullPath); err != nil && !os.IsNotExist(err) {
		return fmt.Errorf("remove audio file: %w", err)
	}
	return nil
}
