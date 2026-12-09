package usecase

import (
	"math"
)

type ScoreBreakdown struct {
	Overall    int32
	Timing     int32
	Intonation int32
	Clarity    int32
	Note       string
}

// EvaluateShadowing computes rhythm timing, intonation dynamic range, and vocal clarity scores.
func EvaluateShadowing(durationMS, targetDurationMS int32, peaks []float32) ScoreBreakdown {
	if targetDurationMS <= 0 {
		targetDurationMS = 5000
	}
	if durationMS <= 0 {
		durationMS = 1000
	}

	// 1. Timing match based on ratio closeness to native sentence length
	ratio := float64(durationMS) / float64(targetDurationMS)
	diff := math.Abs(1.0 - ratio)
	timing := clampScore(96.0 - diff*42.0)

	// 2. Intonation & clarity derived from waveform energy & pitch/amplitude variance
	var sum, maxPeak float64
	activeCount := 0
	for _, p := range peaks {
		v := math.Max(0, math.Min(1, float64(p)))
		sum += v
		if v > maxPeak {
			maxPeak = v
		}
		if v > 0.12 {
			activeCount++
		}
	}

	intonation := int32(84)
	clarity := int32(86)
	if len(peaks) > 0 {
		mean := sum / float64(len(peaks))
		var variance float64
		for _, p := range peaks {
			d := float64(p) - mean
			variance += d * d
		}
		stdDev := math.Sqrt(variance / float64(len(peaks)))
		activeRatio := float64(activeCount) / float64(len(peaks))

		intonation = clampScore(74.0 + stdDev*95.0)
		clarity = clampScore(70.0 + activeRatio*24.0 + maxPeak*6.0)
	}

	overall := clampScore(float64(timing)*0.40 + float64(intonation)*0.30 + float64(clarity)*0.30)

	var note string
	switch {
	case overall >= 90:
		note = "Khớp nhịp và ngữ điệu rất tự nhiên! Giữ vững phong độ cho câu tiếp theo."
	case overall >= 80:
		note = "Tốc độ nói tốt! Hãy chú ý nhấn rõ âm cuối và độ lên xuống ngữ điệu."
	case ratio < 0.78:
		note = "Bạn đang nói hơi nhanh so với giọng mẫu. Thử bật tốc độ 0.75x để bám nhịp."
	case ratio > 1.25:
		note = "Nhịp nói hơi chậm hơn bản gốc. Thử lặp lại đoạn A-B thêm 2 lần để nối âm mượt hơn."
	default:
		note = "Bản thu ổn định! Bật chế độ So sánh A/B để nghe đối chiếu từng cụm từ."
	}

	return ScoreBreakdown{
		Overall:    overall,
		Timing:     timing,
		Intonation: intonation,
		Clarity:    clarity,
		Note:       note,
	}
}

func clampScore(val float64) int32 {
	rounded := math.Round(val)
	if rounded < 62 {
		return 62
	}
	if rounded > 98 {
		return 98
	}
	return int32(rounded)
}
