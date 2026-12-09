import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckCircleIcon, HeadphonesIcon, MicIcon, WaveformIcon } from "@/components/ui/Icons";
import { YouTubeImportBar } from "@/components/features/YouTubeImportBar";
import { HeroStudioPreview } from "@/components/features/HeroStudioPreview";
import { LandingLibrarySection } from "@/components/features/LandingLibrarySection";
import { RecordingRow } from "@/components/features/RecordingRow";
import { SEED_RECORDINGS } from "@/lib/seedData";

const STEPS = [
  {
    num: "01",
    icon: HeadphonesIcon,
    bg: "var(--color-bg-brand-soft)",
    color: "var(--color-brand-primary)",
    title: "Dán link YouTube hoặc chọn từ kho",
    desc: "Nhúng trực tiếp bất kỳ video YouTube có phụ đề nào hoặc chọn hơn 500 bài hội thoại chuẩn US/UK theo trình độ A2-C1.",
  },
  {
    num: "02",
    icon: MicIcon,
    bg: "var(--color-bg-accent-soft)",
    color: "var(--color-accent-orange)",
    title: "Shadowing & Thu âm trực tiếp",
    desc: "Bật tốc độ 0.75x-1.25x, đọc đuổi theo phụ đề đồng bộ kèm phiên âm và thu âm lại từng lượt luyện tập ngay trên web.",
  },
  {
    num: "03",
    icon: WaveformIcon,
    bg: "var(--color-bg-success-soft)",
    color: "var(--color-status-success)",
    title: "Nghe lại & So sánh sóng âm",
    desc: "Tự động lưu lịch sử bản thu trên PostgreSQL. Nghe so sánh A/B giữa giọng gốc và giọng bạn để chỉnh ngữ điệu chuẩn xác.",
  },
];

const WEEK_DAYS = [
  { label: "T2", done: true },
  { label: "T3", done: true },
  { label: "T4", done: true },
  { label: "T5", done: true },
  { label: "T6", done: true },
  { label: "T7", done: true },
  { label: "CN", done: false },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg-surface)]">
      <Navbar />

      {/* 1. HERO SECTION */}
      <section
        className="py-16 lg:py-20"
        style={{
          background: "linear-gradient(180deg, rgba(238, 242, 255, 0.75) 0%, #ffffff 100%)",
        }}
      >
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 lg:grid-cols-[1fr_1.04fr]">
          <div className="space-y-6">
            <Badge tone="amber">Phương pháp Shadowing · Thu âm &amp; So sánh tức thì</Badge>

            <h1 className="text-[40px] font-extrabold leading-[1.18] tracking-[-0.025em] text-[var(--color-text-primary)] sm:text-[52px]">
              Nói tiếng Anh tự nhiên nhờ luyện Shadowing &amp; thu âm mỗi ngày
            </h1>

            <p className="max-w-[560px] text-[17px] leading-7 text-[var(--color-text-secondary)]">
              Dán bất kỳ link video YouTube nào, luyện nhại theo phụ đề đồng bộ từng câu, thu âm trực tiếp trên trình duyệt và so sánh sóng âm với người bản xứ.
            </p>

            {/* Quick YouTube Import Bar */}
            <YouTubeImportBar variant="hero" />

            <div className="flex flex-wrap items-center gap-3.5">
              <Link href="/studio/11111111-1111-1111-1111-111111111101">
                <Button variant="primary" size="lg">
                  Bắt đầu Shadowing ngay
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="secondary" size="lg">
                  Xem Dashboard &amp; Bản thu
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap gap-8 pt-2">
              {[
                { val: "12,400+", desc: "Người luyện nói mỗi ngày" },
                { val: "500+", desc: "Bài hội thoại US / UK" },
                { val: "100%", desc: "Lưu bản thu trên Cloud" },
              ].map((s) => (
                <div key={s.val}>
                  <p className="text-[20px] font-semibold text-[var(--color-brand-primary)]">{s.val}</p>
                  <p className="text-[12px] font-medium text-[var(--color-text-muted)]">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <HeroStudioPreview />
        </div>
      </section>

      {/* 2. HOW IT WORKS */}
      <section id="how-it-works" className="bg-[var(--color-bg-surface)] py-20">
        <div className="mx-auto max-w-[1240px] space-y-12 px-6">
          <div className="mx-auto max-w-[680px] space-y-3 text-center">
            <Badge tone="indigo">QUY TRÌNH 3 BƯỚC</Badge>
            <h2 className="text-[34px] font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
              Luyện Shadowing hiệu quả chỉ trong 15 phút mỗi ngày
            </h2>
            <p className="text-[15px] leading-6 text-[var(--color-text-secondary)]">
              Thiết kế tối ưu cho việc nhúng YouTube, lặp đoạn A-B, ghi âm trực tiếp và nghe lại so sánh mà không cần chuyển đổi nhiều ứng dụng.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((st) => {
              const Icon = st.icon;
              return (
                <Card key={st.num} surface="canvas" elevation="none" className="space-y-4 p-7">
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)]"
                      style={{ backgroundColor: st.bg, color: st.color }}
                    >
                      <Icon size={24} />
                    </span>
                    <span className="text-[28px] font-bold text-[var(--color-border-strong)]">{st.num}</span>
                  </div>
                  <h3 className="text-[20px] font-semibold text-[var(--color-text-primary)]">{st.title}</h3>
                  <p className="text-[15px] leading-6 text-[var(--color-text-secondary)]">{st.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FEATURED LIBRARY */}
      <LandingLibrarySection />

      {/* 4. RECORDING HISTORY & STREAK SHOWCASE */}
      <section className="bg-[var(--color-bg-surface)] py-20">
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 lg:grid-cols-[1.03fr_1fr]">
          <Card surface="canvas" elevation="sm" className="space-y-4 rounded-[var(--radius-xl)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] bg-[var(--color-bg-accent-soft)] p-4">
              <div>
                <p className="text-[14px] font-semibold text-[var(--color-accent-orange)]">
                  Chuỗi luyện tập 12 ngày liên tiếp
                </p>
                <p className="text-[12px] text-[var(--color-text-secondary)]">
                  Mục tiêu hôm nay: 12 / 15 phút Shadowing
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {WEEK_DAYS.map((d) => (
                  <span
                    key={d.label}
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ${
                      d.done
                        ? "bg-[var(--color-accent-orange)] text-white"
                        : "border-[1.5px] border-[var(--color-accent-orange)] bg-white text-[var(--color-accent-orange)]"
                    }`}
                  >
                    {d.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                Lịch sử bản thu · Coffee Shop Small Talk
              </span>
              <Badge tone="indigo">Đã lưu trên Cloud</Badge>
            </div>

            <div className="space-y-3">
              {SEED_RECORDINGS.map((rec) => (
                <RecordingRow key={rec.id} recording={rec} />
              ))}
            </div>
          </Card>

          <div className="space-y-5">
            <Badge tone="amber">THEO DÕI TIẾN BỘ TỪNG NGÀY</Badge>
            <h2 className="text-[34px] font-bold leading-tight tracking-[-0.02em] text-[var(--color-text-primary)]">
              Nghe lại hành trình tiến bộ qua từng bản thu âm của chính bạn
            </h2>
            <p className="text-[15px] leading-6 text-[var(--color-text-secondary)]">
              Khác với việc chỉ nghe thụ động, ShadowFlow lưu trữ toàn bộ quá trình thu âm shadowing của bạn theo từng lượt luyện tập qua Go gRPC Microservices &amp; PostgreSQL để dễ dàng đối chiếu.
            </p>

            <div className="space-y-4 pt-1">
              {[
                {
                  title: "Lưu trữ đầy đủ lịch sử bản thu (Take #1, #2, #3...)",
                  desc: "Tự động đồng bộ file ghi âm chất lượng cao, nghe lại bất cứ lúc nào.",
                },
                {
                  title: "So sánh A/B đồng bộ với video YouTube bản xứ",
                  desc: "Bật chuyển nhanh giữa giọng gốc trên YouTube và giọng bạn ngay trên cùng một thanh sóng âm.",
                },
                {
                  title: "Giữ thói quen luyện nói với Streak & mục tiêu ngày",
                  desc: "Gamification nhẹ nhàng giúp bạn duy trì 15 phút luyện phát âm đều đặn mỗi ngày.",
                },
              ].map((b) => (
                <div key={b.title} className="flex items-start gap-3">
                  <CheckCircleIcon size={22} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[15px] font-medium text-[var(--color-text-primary)]">{b.title}</p>
                    <p className="text-[13px] text-[var(--color-text-secondary)]">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. CTA BANNER */}
      <section className="bg-[var(--color-bg-surface)] pb-20 pt-6">
        <div className="mx-auto max-w-[1240px] px-6">
          <div
            className="flex flex-col items-center gap-5 rounded-[var(--radius-xl)] px-8 py-14 text-center"
            style={{ background: "linear-gradient(90deg, #1e1b4b 0%, #4f46e5 100%)" }}
          >
            <Badge tone="amber">Miễn phí 100% cho người mới bắt đầu</Badge>
            <h2 className="text-[34px] font-bold tracking-[-0.02em] text-white">
              Sẵn sàng cất tiếng nói tiếng Anh tự tin hơn?
            </h2>
            <p className="max-w-[660px] text-[17px] text-[var(--color-text-on-dark-muted)]">
              Thu âm bài shadowing đầu tiên từ video YouTube yêu thích của bạn ngay hôm nay và cảm nhận sự khác biệt chỉ sau 7 ngày.
            </p>
            <Link href="/studio/11111111-1111-1111-1111-111111111101" className="pt-2">
              <Button variant="white" size="lg">
                Bắt đầu luyện Shadowing miễn phí
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
