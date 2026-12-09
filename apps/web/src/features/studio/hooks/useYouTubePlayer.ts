"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PlaybackSpeed } from "@/types/shadowing";

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
            onStateChange?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  loadVideoById: (videoId: string) => void;
  destroy: () => void;
}

interface UseYouTubePlayerOptions {
  videoId: string;
  segmentStart: number;
  segmentEnd: number;
  loopSegment: boolean;
  autoPauseAfterSegment: boolean;
  onTimeTick?: (currentSec: number) => void;
  onSegmentComplete?: () => void;
}

export function useYouTubePlayer({
  videoId,
  segmentStart,
  segmentEnd,
  loopSegment,
  autoPauseAfterSegment,
  onTimeTick,
  onSegmentComplete,
}: UseYouTubePlayerOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const prevTimeRef = useRef<number>(0);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeedState] = useState<PlaybackSpeed>(1.0);

  const segmentRef = useRef({
    segmentStart,
    segmentEnd,
    loopSegment,
    autoPauseAfterSegment,
    onTimeTick,
    onSegmentComplete,
  });
  segmentRef.current = {
    segmentStart,
    segmentEnd,
    loopSegment,
    autoPauseAfterSegment,
    onTimeTick,
    onSegmentComplete,
  };

  useEffect(() => {
    let mounted = true;

    const initPlayer = () => {
      if (!mounted || !containerRef.current || !window.YT?.Player) return;
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }

      playerRef.current = new window.YT.Player(containerRef.current, {
        videoId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          cc_load_policy: 1,
        },
        events: {
          onReady: () => {
            if (!mounted) return;
            setIsReady(true);
            setDuration(playerRef.current?.getDuration() || 0);
          },
          onStateChange: (ev) => {
            if (!mounted) return;
            const playingState = window.YT?.PlayerState?.PLAYING ?? 1;
            const nowPlaying = ev.data === playingState;
            setIsPlaying(nowPlaying);
            if (nowPlaying && playerRef.current) {
              prevTimeRef.current = playerRef.current.getCurrentTime();
              const d = playerRef.current.getDuration();
              if (d > 0) setDuration(d);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };
    }

    return () => {
      mounted = false;
      playerRef.current?.destroy();
      playerRef.current = null;
      setIsReady(false);
    };
  }, [videoId]);

  // Poll timestamp cleanly: only trigger loop/auto-pause when naturally crossing `end`
  // so manual scrubbing or free continuous playback is never interrupted unexpectedly.
  useEffect(() => {
    if (!isReady) return;
    const timer = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;

      const now = p.getCurrentTime();
      const prev = prevTimeRef.current;
      prevTimeRef.current = now;
      setCurrentTime(now);

      const {
        segmentStart: start,
        segmentEnd: end,
        loopSegment: loop,
        autoPauseAfterSegment: autoPause,
        onTimeTick: tickCb,
        onSegmentComplete: completeCb,
      } = segmentRef.current;

      if (isPlaying) {
        tickCb?.(now);
      }

      const crossedSegmentEnd =
        isPlaying && end > start && prev >= start - 0.5 && prev < end && now >= end;

      if (crossedSegmentEnd) {
        if (loop) {
          p.seekTo(start, true);
          prevTimeRef.current = start;
        } else if (autoPause) {
          p.pauseVideo();
          completeCb?.();
        }
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [isReady, isPlaying]);

  const playSegment = useCallback((start?: number) => {
    const p = playerRef.current;
    if (!p) return;
    const target = start ?? segmentRef.current.segmentStart;
    prevTimeRef.current = target;
    p.seekTo(target, true);
    p.playVideo();
  }, []);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (isPlaying) {
      p.pauseVideo();
    } else {
      p.playVideo();
    }
  }, [isPlaying]);

  const pause = useCallback(() => {
    playerRef.current?.pauseVideo();
  }, []);

  const seekTo = useCallback((sec: number) => {
    const clamped = Math.max(0, sec);
    prevTimeRef.current = clamped;
    playerRef.current?.seekTo(clamped, true);
    setCurrentTime(clamped);
  }, []);

  const rewind = useCallback((deltaSec = 3) => {
    const p = playerRef.current;
    if (!p) return;
    const target = Math.max(0, p.getCurrentTime() - deltaSec);
    prevTimeRef.current = target;
    p.seekTo(target, true);
    setCurrentTime(target);
  }, []);

  const setSpeed = useCallback((next: PlaybackSpeed) => {
    setSpeedState(next);
    playerRef.current?.setPlaybackRate(next);
  }, []);

  return {
    containerRef,
    isReady,
    isPlaying,
    currentTime,
    duration,
    speed,
    playSegment,
    togglePlay,
    pause,
    seekTo,
    rewind,
    setSpeed,
  };
}
