export function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function formatMs(ms: number): string {
  return formatSeconds(Math.round(ms / 1000));
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Vừa xong";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return "Vừa xong";
  if (diffMin < 60) return `${diffMin} phút trước`;
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return `Hôm nay ${hh}:${mm}`;
  }
  const dd = String(date.getDate()).padStart(2, "0");
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mo}, ${hh}:${mm}`;
}

const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function extractYouTubeVideoId(raw: string): string | null {
  const trimmed = raw.trim();
  if (YT_ID_REGEX.test(trimmed)) return trimmed;
  try {
    const normalized = trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
    const u = new URL(normalized);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname === "/watch") {
        const v = u.searchParams.get("v");
        return v && YT_ID_REGEX.test(v) ? v : null;
      }
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts.length >= 2 && ["embed", "shorts", "live"].includes(parts[0])) {
        return YT_ID_REGEX.test(parts[1]) ? parts[1] : null;
      }
    }
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id && YT_ID_REGEX.test(id) ? id : null;
    }
  } catch {
    return null;
  }
  return null;
}
