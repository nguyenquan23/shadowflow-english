-- ShadowFlow PostgreSQL 16 Initialization Schema & Seed Data
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. LESSONS & SYNCED YOUTUBE TRANSCRIPTS
-- ============================================================
CREATE TABLE IF NOT EXISTS lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    youtube_video_id VARCHAR(32) NOT NULL,
    youtube_url TEXT NOT NULL,
    channel_name TEXT NOT NULL DEFAULT 'YouTube English',
    level VARCHAR(24) NOT NULL DEFAULT 'B1 Trung cấp',
    accent VARCHAR(24) NOT NULL DEFAULT 'US Accent',
    category VARCHAR(48) NOT NULL DEFAULT 'Giao tiếp hàng ngày',
    duration_sec INT NOT NULL DEFAULT 120 CHECK (duration_sec > 0),
    learner_count INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lessons_category ON lessons(category);
CREATE INDEX IF NOT EXISTS idx_lessons_accent ON lessons(accent);
CREATE INDEX IF NOT EXISTS idx_lessons_created_at ON lessons(created_at DESC);

CREATE TABLE IF NOT EXISTS transcript_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    line_index INT NOT NULL CHECK (line_index >= 0),
    start_sec DOUBLE PRECISION NOT NULL CHECK (start_sec >= 0),
    end_sec DOUBLE PRECISION NOT NULL CHECK (end_sec > start_sec),
    text_en TEXT NOT NULL,
    phonetics TEXT NOT NULL DEFAULT '',
    text_vi TEXT NOT NULL DEFAULT '',
    UNIQUE (lesson_id, line_index)
);

CREATE INDEX IF NOT EXISTS idx_transcript_lines_lesson ON transcript_lines(lesson_id, line_index);

-- ============================================================
-- 2. SHADOWING RECORDINGS & DAILY STREAK TRACKING
-- ============================================================
CREATE TABLE IF NOT EXISTS recordings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    lesson_title TEXT NOT NULL,
    accent VARCHAR(24) NOT NULL DEFAULT 'US Accent',
    take_number INT NOT NULL CHECK (take_number > 0),
    line_index INT NOT NULL DEFAULT 0,
    total_lines INT NOT NULL DEFAULT 1,
    duration_ms INT NOT NULL CHECK (duration_ms >= 0),
    mime_type VARCHAR(64) NOT NULL DEFAULT 'audio/webm',
    audio_path TEXT NOT NULL DEFAULT '',
    overall_score INT NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
    timing_score INT NOT NULL CHECK (timing_score BETWEEN 0 AND 100),
    intonation_score INT NOT NULL CHECK (intonation_score BETWEEN 0 AND 100),
    clarity_score INT NOT NULL CHECK (clarity_score BETWEEN 0 AND 100),
    waveform_peaks REAL[] NOT NULL DEFAULT '{}',
    coaching_note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recordings_lesson ON recordings(lesson_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recordings_created ON recordings(created_at DESC);

CREATE TABLE IF NOT EXISTS practice_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    practice_date DATE NOT NULL UNIQUE,
    minutes_practiced INT NOT NULL DEFAULT 0 CHECK (minutes_practiced >= 0),
    recordings_count INT NOT NULL DEFAULT 0 CHECK (recordings_count >= 0)
);

CREATE TABLE IF NOT EXISTS teacher_feedbacks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recording_id UUID NOT NULL REFERENCES recordings(id) ON DELETE CASCADE,
    teacher_name TEXT NOT NULL DEFAULT 'Cô Minh Anh',
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    pronunciation_score INT NOT NULL CHECK (pronunciation_score BETWEEN 0 AND 100),
    comment TEXT NOT NULL,
    timestamp_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(24) NOT NULL DEFAULT 'good' CHECK (status IN ('needs_practice', 'good', 'excellent')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_teacher_feedbacks_recording
    ON teacher_feedbacks(recording_id, created_at DESC);

-- ============================================================
-- 3. SEED DATA (Matches Figma ShadowFlow Screens)
-- ============================================================
INSERT INTO lessons (id, title, description, youtube_video_id, youtube_url, channel_name, level, accent, category, duration_sec, learner_count)
VALUES
(
    '11111111-1111-1111-1111-111111111101',
    'Coffee Shop Small Talk',
    'Luyện phản xạ gọi đồ uống, hỏi thăm tự nhiên và kỹ thuật nối âm chuẩn giọng Mỹ.',
    '5b9N732lK4Y',
    'https://www.youtube.com/watch?v=5b9N732lK4Y',
    'Everyday English with Emma',
    'B1 Trung cấp',
    'US Accent',
    'Giao tiếp hàng ngày',
    135,
    3240
),
(
    '11111111-1111-1111-1111-111111111102',
    'Daily Standup & Tech Update',
    'Cách trình bày tiến độ công việc ngắn gọn, rõ ràng trong cuộc họp nhóm phần mềm quốc tế.',
    'v_c2f8M5r4A',
    'https://www.youtube.com/watch?v=v_c2f8M5r4A',
    'Speak Confident English',
    'B2 Khá',
    'US Accent',
    'Công sở & Phỏng vấn',
    110,
    2150
),
(
    '11111111-1111-1111-1111-111111111103',
    'TED Talk: Tiny Habits That Stick',
    'Luyện nhấn trọng âm câu và ngữ điệu thuyết trình cuốn hút với giọng Anh chuẩn.',
    'AdKUJxjn-R8',
    'https://www.youtube.com/watch?v=AdKUJxjn-R8',
    'TEDx Talks',
    'B2-C1',
    'UK Accent',
    'IELTS Speaking',
    185,
    4820
)
ON CONFLICT (id) DO NOTHING;

-- Seed Transcripts for Lesson 1 (Coffee Shop Small Talk)
INSERT INTO transcript_lines (lesson_id, line_index, start_sec, end_sec, text_en, phonetics, text_vi)
VALUES
('11111111-1111-1111-1111-111111111101', 0, 0, 7, 'Hi there! Welcome to Morning Brew. What can I get started for you today?', '/hai thehr! WEL-kuhm too MOR-ning broo/', 'Chào bạn! Chào mừng đến Morning Brew. Hôm nay bạn muốn gọi gì nào?'),
('11111111-1111-1111-1111-111111111101', 1, 8, 14, 'Could I get an iced oat latte, please?', '/kud ai get uhn aist oht LAH-tay, pleez/', 'Cho tôi một ly latte yến mạch đá nhé?'),
('11111111-1111-1111-1111-111111111101', 2, 15, 22, 'Sure thing! Would you like any syrup or an extra shot of espresso in that?', '/shoor thing! wud yoo laik EH-nee SIHR-uhp/', 'Chắc chắn rồi! Bạn có muốn thêm siro hay một shot espresso nữa không?'),
('11111111-1111-1111-1111-111111111101', 3, 23, 30, 'Just a tiny splash of vanilla would be awesome, thanks so much!', '/juhst uh TAI-nee splash uhv vuh-NIHL-uh/', 'Chỉ cần thêm chút vani thôi là tuyệt lắm rồi, cảm ơn nhiều nhé!'),
('11111111-1111-1111-1111-111111111101', 4, 31, 38, 'Got it. And is that going to be for here or to go?', '/gaht iht. and ihz that GOH-ing too bee for heer/', 'Rõ rồi ạ. Bạn dùng tại quán hay mang đi thế?'),
('11111111-1111-1111-1111-111111111101', 5, 39, 46, 'To go, please. I am running a little late for my morning standup.', '/too goh, pleez. aim RUHN-ing uh LIH-tuhl layt/', 'Mang đi nhé. Tôi đang hơi trễ buổi họp sáng một chút.')
ON CONFLICT (lesson_id, line_index) DO NOTHING;

-- Seed Transcripts for Lesson 2 (Daily Standup & Tech Update)
INSERT INTO transcript_lines (lesson_id, line_index, start_sec, end_sec, text_en, phonetics, text_vi)
VALUES
('11111111-1111-1111-1111-111111111102', 0, 0, 8, 'Good morning everyone! Yesterday I wrapped up the gRPC API gateway integration.', '/gud MOR-ning EH-vree-wuhn/', 'Chào buổi sáng mọi người! Hôm qua tôi đã hoàn thiện tích hợp gRPC API Gateway.'),
('11111111-1111-1111-1111-111111111102', 1, 9, 17, 'Today I am focusing on writing unit tests and optimizing our PostgreSQL queries.', '/tuh-DAY aim FOH-kuh-sing ahn RAI-ting/', 'Hôm nay tôi tập trung viết unit test và tối ưu các truy vấn PostgreSQL.'),
('11111111-1111-1111-1111-111111111102', 2, 18, 26, 'No blockers on my end, though I would love a quick code review this afternoon.', '/noh BLAH-kerz ahn mai end/', 'Hiện tôi không có vướng mắc gì, chỉ cần nhờ mọi người review code nhanh chiều nay.'),
('11111111-1111-1111-1111-111111111102', 3, 27, 35, 'Sounds great! Let us sync right after lunch to finalize the deployment checklist.', '/saundz grayt! let uhs singk rait AF-ter luhnch/', 'Tuyệt vời! Chiều ăn trưa xong chúng ta khớp lại checklist triển khai nhé.')
ON CONFLICT (lesson_id, line_index) DO NOTHING;

-- Seed Transcripts for Lesson 3 (TED Talk: Tiny Habits That Stick)
INSERT INTO transcript_lines (lesson_id, line_index, start_sec, end_sec, text_en, phonetics, text_vi)
VALUES
('11111111-1111-1111-1111-111111111103', 0, 0, 9, 'Lasting change does not come from massive bursts of motivation.', '/LAH-sting chaynj duhz naht kuhm fruhm MA-sihv/', 'Thay đổi bền vững không đến từ những đợt động lực bùng nổ nhất thời.'),
('11111111-1111-1111-1111-111111111103', 1, 10, 19, 'Instead, it grows from tiny habits you can repeat effortlessly every single day.', '/ihn-STED, iht grohz fruhm TAI-nee HA-bihts/', 'Thay vào đó, nó lớn lên từ những thói quen nhỏ bạn dễ dàng lặp lại mỗi ngày.'),
('11111111-1111-1111-1111-111111111103', 2, 20, 29, 'When you shrink the behavior down to two minutes, resistance simply disappears.', '/wen yoo shringk thuh bee-HAY-vyer daun/', 'Khi bạn thu nhỏ hành động xuống còn hai phút, sự trì hoãn sẽ tự biến mất.'),
('11111111-1111-1111-1111-111111111103', 3, 30, 39, 'Celebrate each small win immediately so your brain wires the habit in.', '/SEH-luh-brayt eech smawl wihn/', 'Hãy ăn mừng ngay mỗi chiến thắng nhỏ để não bộ ghi nhớ thói quen đó.')
ON CONFLICT (lesson_id, line_index) DO NOTHING;

-- Seed Sample Recordings & Practice Streak
INSERT INTO recordings (id, lesson_id, lesson_title, accent, take_number, line_index, total_lines, duration_ms, mime_type, audio_path, overall_score, timing_score, intonation_score, clarity_score, waveform_peaks, coaching_note, created_at)
VALUES
(
    '22222222-2222-2222-2222-222222222201',
    '11111111-1111-1111-1111-111111111101',
    'Coffee Shop Small Talk',
    'US Accent',
    1, 1, 6, 4800, 'audio/webm', '',
    76, 74, 78, 76,
    ARRAY[0.2,0.45,0.7,0.5,0.3,0.65,0.85,0.55,0.4,0.6,0.75,0.45,0.35,0.5,0.6,0.3]::REAL[],
    'Chú ý nối âm "Could I" và giữ nhịp ổn định ở cuối câu.',
    NOW() - INTERVAL '1 day'
),
(
    '22222222-2222-2222-2222-222222222202',
    '11111111-1111-1111-1111-111111111101',
    'Coffee Shop Small Talk',
    'US Accent',
    2, 1, 6, 4400, 'audio/webm', '',
    84, 86, 82, 84,
    ARRAY[0.25,0.5,0.8,0.6,0.35,0.7,0.9,0.65,0.45,0.7,0.85,0.55,0.4,0.6,0.65,0.35]::REAL[],
    'Nhịp điệu tiến bộ rõ rệt! Nhấn âm cuối /z/ ở từ "please" rõ hơn chút nữa.',
    NOW() - INTERVAL '15 minutes'
),
(
    '22222222-2222-2222-2222-222222222203',
    '11111111-1111-1111-1111-111111111101',
    'Coffee Shop Small Talk',
    'US Accent',
    3, 1, 6, 4200, 'audio/webm', '',
    92, 94, 90, 91,
    ARRAY[0.22,0.48,0.85,0.72,0.38,0.78,0.94,0.68,0.42,0.76,0.92,0.6,0.38,0.72,0.8,0.4]::REAL[],
    'Khớp nhịp và ngữ điệu rất tự nhiên! Tăng +8% so với Take #2.',
    NOW() - INTERVAL '5 minutes'
),
(
    '22222222-2222-2222-2222-222222222204',
    '11111111-1111-1111-1111-111111111102',
    'Daily Standup & Tech Update',
    'US Accent',
    1, 0, 4, 5100, 'audio/webm', '',
    89, 91, 87, 89,
    ARRAY[0.3,0.6,0.82,0.55,0.4,0.75,0.88,0.62,0.5,0.72,0.8,0.52,0.42,0.65,0.58,0.28]::REAL[],
    'Phát âm thuật ngữ kỹ thuật rõ ràng, tốc độ nói đều đặn.',
    NOW() - INTERVAL '12 hours'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO practice_sessions (practice_date, minutes_practiced, recordings_count)
VALUES
(CURRENT_DATE - 5, 16, 4),
(CURRENT_DATE - 4, 15, 3),
(CURRENT_DATE - 3, 18, 5),
(CURRENT_DATE - 2, 15, 4),
(CURRENT_DATE - 1, 14, 3),
(CURRENT_DATE, 12, 3)
ON CONFLICT (practice_date) DO NOTHING;
