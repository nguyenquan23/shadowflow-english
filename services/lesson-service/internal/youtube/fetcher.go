package youtube

import (
	"context"
	"encoding/json"
	"encoding/xml"
	"fmt"
	"html"
	"io"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"shadowflow/lesson-service/internal/domain"
)

type VideoMetadata struct {
	Title       string
	ChannelName string
	DurationSec int32
	Transcript  []domain.TranscriptLine
}

type Fetcher struct {
	httpClient *http.Client
}

func NewFetcher() *Fetcher {
	return &Fetcher{
		httpClient: &http.Client{Timeout: 10 * time.Second},
	}
}

var playerResponsePattern = regexp.MustCompile(`ytInitialPlayerResponse\s*=\s*(\{.+?\});`)

type ytPlayerResponse struct {
	VideoDetails struct {
		Title         string `json:"title"`
		Author        string `json:"author"`
		LengthSeconds string `json:"lengthSeconds"`
	} `json:"videoDetails"`
	Captions struct {
		PlayerCaptionsTracklistRenderer struct {
			CaptionTracks []struct {
				BaseURL      string `json:"baseUrl"`
				LanguageCode string `json:"languageCode"`
				Kind         string `json:"kind"`
			} `json:"captionTracks"`
		} `json:"playerCaptionsTracklistRenderer"`
	} `json:"captions"`
}

type timedTextXML struct {
	Texts []struct {
		Start string `xml:"start,attr"`
		Dur   string `xml:"dur,attr"`
		Body  string `xml:",chardata"`
	} `xml:"text"`
}

// FetchMetadata fetches title, channel, real duration, and English captions (if available)
// from a public YouTube watch page. Never fails import — gracefully falls back to timed segments.
func (f *Fetcher) FetchMetadata(ctx context.Context, videoID string) VideoMetadata {
	meta := VideoMetadata{
		Title:       fmt.Sprintf("YouTube Shadowing (%s)", videoID),
		ChannelName: "YouTube Import",
		DurationSec: 60,
	}

	watchURL := fmt.Sprintf("https://www.youtube.com/watch?v=%s&hl=en", videoID)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, watchURL, nil)
	if err != nil {
		meta.Transcript = BuildTimedSegments(meta.DurationSec, 8)
		return meta
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36")
	req.Header.Set("Accept-Language", "en-US,en;q=0.9")

	resp, err := f.httpClient.Do(req)
	if err == nil {
		defer resp.Body.Close()
		bodyBytes, readErr := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
		if readErr == nil {
			if match := playerResponsePattern.FindSubmatch(bodyBytes); len(match) >= 2 {
				var parsed ytPlayerResponse
				if jsonErr := json.Unmarshal(match[1], &parsed); jsonErr == nil {
					if t := strings.TrimSpace(parsed.VideoDetails.Title); t != "" {
						meta.Title = t
					}
					if a := strings.TrimSpace(parsed.VideoDetails.Author); a != "" {
						meta.ChannelName = a
					}
					if sec, convErr := strconv.Atoi(parsed.VideoDetails.LengthSeconds); convErr == nil && sec > 0 {
						meta.DurationSec = int32(sec)
					}

					if trackURL := selectBestEnglishCaptionURL(parsed); trackURL != "" {
						if lines, capErr := f.fetchCaptionLines(ctx, trackURL); capErr == nil && len(lines) > 0 {
							meta.Transcript = lines
						}
					}
				}
			}
		}
	}

	if len(meta.Transcript) == 0 {
		meta.Transcript = BuildTimedSegments(meta.DurationSec, 8)
	}
	return meta
}

func selectBestEnglishCaptionURL(parsed ytPlayerResponse) string {
	tracks := parsed.Captions.PlayerCaptionsTracklistRenderer.CaptionTracks
	var fallbackAuto string
	for _, tr := range tracks {
		lang := strings.ToLower(tr.LanguageCode)
		if lang == "en" || strings.HasPrefix(lang, "en-") {
			if tr.Kind != "asr" {
				return tr.BaseURL
			}
			if fallbackAuto == "" {
				fallbackAuto = tr.BaseURL
			}
		}
	}
	return fallbackAuto
}

func (f *Fetcher) fetchCaptionLines(ctx context.Context, captionURL string) ([]domain.TranscriptLine, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, captionURL, nil)
	if err != nil {
		return nil, err
	}
	resp, err := f.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	data, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return nil, err
	}

	var doc timedTextXML
	if err := xml.Unmarshal(data, &doc); err != nil {
		return nil, err
	}

	// Merge short YouTube caption fragments into natural ~5-9s shadowing sentences (up to 40 lines).
	var lines []domain.TranscriptLine
	var bufText strings.Builder
	var segStart, segEnd float64
	hasActive := false

	flush := func() {
		text := strings.Join(strings.Fields(bufText.String()), " ")
		if text == "" || segEnd <= segStart {
			bufText.Reset()
			hasActive = false
			return
		}
		lines = append(lines, domain.TranscriptLine{
			LineIndex: int32(len(lines)),
			StartSec:  math.Round(segStart*10) / 10,
			EndSec:    math.Round(segEnd*10) / 10,
			TextEN:    text,
			Phonetics: "Phụ đề tự động từ YouTube CC",
			TextVI:    "",
		})
		bufText.Reset()
		hasActive = false
	}

	for _, item := range doc.Texts {
		start, err1 := strconv.ParseFloat(item.Start, 64)
		dur, err2 := strconv.ParseFloat(item.Dur, 64)
		if err1 != nil || err2 != nil {
			continue
		}
		clean := strings.Join(strings.Fields(html.UnescapeString(item.Body)), " ")
		if clean == "" {
			continue
		}
		if !hasActive {
			segStart = start
			segEnd = start + math.Max(1.0, dur)
			bufText.WriteString(clean)
			hasActive = true
		} else {
			if bufText.Len() > 0 {
				bufText.WriteByte(' ')
			}
			bufText.WriteString(clean)
			segEnd = math.Max(segEnd, start+math.Max(1.0, dur))
		}

		endsSentence := strings.HasSuffix(clean, ".") || strings.HasSuffix(clean, "?") || strings.HasSuffix(clean, "!")
		if (endsSentence && segEnd-segStart >= 3.5) || segEnd-segStart >= 8.0 {
			flush()
			if len(lines) >= 40 {
				break
			}
		}
	}
	if hasActive && len(lines) < 40 {
		flush()
	}
	return lines, nil
}

// BuildTimedSegments partitions the entire video duration into evenly spaced shadowing segments.
func BuildTimedSegments(durationSec, chunkSec int32) []domain.TranscriptLine {
	if durationSec <= 0 {
		durationSec = 48
	}
	if chunkSec <= 0 {
		chunkSec = 8
	}
	// Cap total auto-generated segments at 30 for very long videos
	if durationSec/chunkSec > 30 {
		chunkSec = int32(math.Ceil(float64(durationSec) / 30.0))
	}

	var lines []domain.TranscriptLine
	var idx int32
	for start := int32(0); start < durationSec; start += chunkSec {
		end := start + chunkSec
		if end > durationSec {
			end = durationSec
		}
		if end <= start {
			break
		}
		lines = append(lines, domain.TranscriptLine{
			LineIndex: idx,
			StartSec:  float64(start),
			EndSec:    float64(end),
			TextEN:    fmt.Sprintf("Đoạn %d (%s - %s) — Luyện nghe & Shadowing theo video", idx+1, formatClock(start), formatClock(end)),
			Phonetics: "Bấm vào đoạn này để nhảy video tới đúng mốc thời gian",
			TextVI:    "Bạn có thể bấm + Thêm câu phụ đề để gõ câu tiếng Anh cụ thể cho đoạn này.",
		})
		idx++
	}
	return lines
}

func formatClock(sec int32) string {
	m := sec / 60
	s := sec % 60
	return fmt.Sprintf("%02d:%02d", m, s)
}
