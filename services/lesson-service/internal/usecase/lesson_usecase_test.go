package usecase

import "testing"

func TestExtractYouTubeVideoID(t *testing.T) {
	tests := []struct {
		name    string
		input   string
		want    string
		wantErr bool
	}{
		{name: "standard watch url", input: "https://www.youtube.com/watch?v=5b9N732lK4Y", want: "5b9N732lK4Y"},
		{name: "watch url with extra params", input: "https://youtube.com/watch?v=AdKUJxjn-R8&t=42s", want: "AdKUJxjn-R8"},
		{name: "short youtu.be url", input: "https://youtu.be/v_c2f8M5r4A?si=abc", want: "v_c2f8M5r4A"},
		{name: "embed url", input: "https://www.youtube.com/embed/5b9N732lK4Y", want: "5b9N732lK4Y"},
		{name: "shorts url", input: "https://www.youtube.com/shorts/5b9N732lK4Y", want: "5b9N732lK4Y"},
		{name: "raw video id", input: "5b9N732lK4Y", want: "5b9N732lK4Y"},
		{name: "invalid host", input: "https://vimeo.com/123456789", wantErr: true},
		{name: "missing video id", input: "https://www.youtube.com/watch?v=short", wantErr: true},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := ExtractYouTubeVideoID(tc.input)
			if tc.wantErr {
				if err == nil {
					t.Fatalf("expected error for %q, got %q", tc.input, got)
				}
				return
			}
			if err != nil {
				t.Fatalf("unexpected error for %q: %v", tc.input, err)
			}
			if got != tc.want {
				t.Fatalf("ExtractYouTubeVideoID(%q) = %q, want %q", tc.input, got, tc.want)
			}
		})
	}
}
