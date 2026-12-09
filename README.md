# ShadowFlow — English Shadowing & Recording Platform

Nền tảng luyện Shadowing tiếng Anh nhúng trực tiếp video YouTube, tích hợp thu âm trình duyệt, so sánh sóng âm A/B và lưu trữ lịch sử bản thu.

## Kiến trúc hệ thống

- **Frontend (`apps/web`)**: Next.js 15 (App Router, TypeScript), Tailwind CSS v4 + Design System Tokens (`tokens.css` đồng bộ 1:1 từ Figma), YouTube IFrame Player API (A–B loop, tốc độ 0.75x–1.25x, tự dừng thu âm), Web Audio API + MediaRecorder.
- **API Gateway (`services/api-gateway`)**: Go + Chi REST API (`:8080`) gọi nội bộ tới các microservices qua **gRPC**.
- **Lesson Service (`services/lesson-service`)**: Go + **gRPC** (`:50051`) + PostgreSQL (`pgx/v5`) quản lý bài học YouTube và phụ đề đồng bộ EN/VI.
- **Recording Service (`services/recording-service`)**: Go + **gRPC** (`:50052`) + PostgreSQL (`pgx/v5`) + **Supabase Storage** (production) / Local Storage (dev) lưu file ghi âm WebM/Opus, điểm khớp nhịp và chuỗi Streak.
- **Contracts (`proto/`)**: Protobuf v3 (`lesson/v1/lesson.proto`, `recording/v1/recording.proto`).

---

## Deploy Production (Supabase + Render + Netlify)

### 1. Database & Audio Storage — Supabase (Đã khởi tạo sẵn)
- Project: `web hoc tieng anh` (`https://wxdrwuqpsiffbdudyaac.supabase.co`)
- Đã áp dụng migration `create_shadowflow_schema` (4 bảng + RLS), nạp dữ liệu mẫu và tạo private Storage bucket `recordings`.
- Lấy 2 secret từ Supabase Dashboard → **Project Settings**:
  1. **Database → Connection string → Transaction pooler (IPv4, port `6543`)** → dùng cho `DATABASE_URL` (nhớ thêm `?sslmode=require`).
  2. **API → `service_role` secret key** → dùng cho `SUPABASE_SERVICE_ROLE_KEY`.

### 2. Backend Go gRPC — Render
1. Push repository lên GitHub.
2. Vào **Render Dashboard → New → Blueprint**, chọn repo chứa [render.yaml](render.yaml).
3. Điền 2 biến secret `DATABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY`, rồi bấm **Apply**.
4. Kiểm tra healthcheck sau khi deploy xong: `https://<ten-service>.onrender.com/health`.

### 3. Frontend Next.js — Netlify
1. Vào **Netlify Dashboard → Add new site → Import an existing project**, chọn repo GitHub (Netlify sẽ tự động nhận cấu hình `base = "apps/web"` và `@netlify/plugin-nextjs` từ [netlify.toml](netlify.toml)).
2. Thêm biến môi trường (**Site configuration → Environment variables**):
   - `NEXT_PUBLIC_API_URL=https://<ten-service>.onrender.com/api/v1`
3. Bấm **Deploy site**, sau đó thêm domain Netlify (`https://<ten-site>.netlify.app`) vào biến `CORS_ORIGINS` trên Render.

---

## Chạy Local (Docker + Next.js)

```powershell
# 1. Backend (PostgreSQL 16 + 3 Go gRPC Microservices)
docker compose up --build -d

# 2. Frontend Next.js
cd apps/web
npm.cmd install
npm.cmd run dev
```
