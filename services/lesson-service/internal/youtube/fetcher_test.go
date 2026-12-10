package youtube

import "testing"

func TestBuildTimedSegmentsCoversFullDuration(t *testing.T) {
	lines := BuildTimedSegments(46, 8)
	if len(lines) != 6 {
		t.Fatalf("expected 6 segments for 46s video with 8s chunks, got %d", len(lines))
	}
	if lines[0].StartSec != 0 || lines[0].EndSec != 8 {
		t.Fatalf("unexpected first segment: %+v", lines[0])
	}
	last := lines[len(lines)-1]
	if last.StartSec != 40 || last.EndSec != 46 {
		t.Fatalf("expected last segment 40..46, got %.1f..%.1f", last.StartSec, last.EndSec)
	}
}
