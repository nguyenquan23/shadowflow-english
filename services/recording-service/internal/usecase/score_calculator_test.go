package usecase

import "testing"

func TestEvaluateShadowing(t *testing.T) {
	goodPeaks := []float32{0.2, 0.55, 0.85, 0.45, 0.72, 0.9, 0.38, 0.65}
	good := EvaluateShadowing(5100, 5000, goodPeaks)
	if good.Overall < 85 || good.Overall > 98 {
		t.Fatalf("expected high score for well-timed energetic take, got %+v", good)
	}

	rushed := EvaluateShadowing(2200, 6000, []float32{0.15, 0.18, 0.16, 0.14})
	if rushed.Timing >= good.Timing {
		t.Fatalf("expected rushed take timing (%d) < good take timing (%d)", rushed.Timing, good.Timing)
	}
}
