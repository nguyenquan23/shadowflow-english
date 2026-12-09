package usecase

import "testing"

func TestNormalizeFeedbackStatus(t *testing.T) {
	if got := normalizeFeedbackStatus("excellent", 3); got != "excellent" {
		t.Fatalf("expected explicit status excellent, got %q", got)
	}
	if got := normalizeFeedbackStatus("", 5); got != "excellent" {
		t.Fatalf("expected derived excellent for rating 5, got %q", got)
	}
	if got := normalizeFeedbackStatus("", 2); got != "needs_practice" {
		t.Fatalf("expected derived needs_practice for rating 2, got %q", got)
	}
	if got := normalizeFeedbackStatus("unknown", 4); got != "good" {
		t.Fatalf("expected fallback good for rating 4, got %q", got)
	}
}
