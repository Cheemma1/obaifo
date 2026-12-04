"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/shared/lib/cn";
import { FOREST_SONGS } from "./songs";

const MUTE_KEY = "obaifo.forest.muted";
const LEFT_KEY = "obaifo.forest.songOff";
const VOLUME = 0.55;
const FADE_MS = 1200;

type Status = "idle" | "playing" | "blocked" | "unavailable";

function readFlag(key: string) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
const listeners = new Set<() => void>();
const memory: Record<string, boolean> = {};
function writeFlag(key: string, on: boolean) {
  memory[key] = on;
  try {
    if (on) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    /* storage unavailable: the choice lasts for this visit only */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
/** A remembered on/off choice, read after hydration so server and client agree. */
function useFlag(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => memory[key] ?? readFlag(key),
    () => false,
  );
}

/**
 * Plays the forest song while the visitor walks the path. It fades in once
 * they step past the gate and fades out when they leave the forest. They can
 * mute it, or leave the song altogether (remembered on this device) and bring
 * it back later. Browsers may refuse sound before the first tap; then a button
 * offers it, and the first tap or key press anywhere starts it.
 */
export function ForestSong({ walking }: { walking: boolean }) {
  const { t } = useI18n();
  const s = t.browse.forest.song;
  const audio = useRef<HTMLAudioElement | null>(null);
  const fade = useRef(0);
  const failed = useRef(new Set<number>());
  const [status, setStatus] = useState<Status>("idle");
  const muted = useFlag(MUTE_KEY);
  const left = useFlag(LEFT_KEY);
  const [track, setTrack] = useState(0);

  const fadeTo = useCallback((target: number, then?: () => void) => {
    const el = audio.current;
    if (!el) return;
    cancelAnimationFrame(fade.current);
    const from = el.volume;
    const begin = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - begin) / FADE_MS);
      el.volume = from + (target - from) * k;
      if (k < 1) fade.current = requestAnimationFrame(step);
      else then?.();
    };
    fade.current = requestAnimationFrame(step);
  }, []);

  const start = useCallback(() => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) el.volume = 0;
    el.play().then(
      () => {
        setStatus("playing");
        fadeTo(VOLUME);
      },
      (err: DOMException) => {
        // Sound refused until the visitor interacts with the page.
        if (err?.name === "NotAllowedError") setStatus("blocked");
      },
    );
  }, [fadeTo]);

  const stop = useCallback(() => {
    const el = audio.current;
    if (!el || el.paused) return;
    fadeTo(0, () => el.pause());
  }, [fadeTo]);

  const shouldPlay = walking && !left && status !== "unavailable";

  // Walk in: play. Walk out, or leave the song: fade away.
  // `track` is a dependency so a new track picks up where the last one stopped.
  useEffect(() => {
    if (shouldPlay) start();
    else stop();
  }, [shouldPlay, track, start, stop]);

  // If the browser blocked sound, the first tap or key anywhere starts it.
  useEffect(() => {
    if (status !== "blocked" || !shouldPlay) return;
    const retry = () => start();
    window.addEventListener("pointerdown", retry, { once: true });
    window.addEventListener("keydown", retry, { once: true });
    return () => {
      window.removeEventListener("pointerdown", retry);
      window.removeEventListener("keydown", retry);
    };
  }, [status, shouldPlay, start]);

  useEffect(() => () => cancelAnimationFrame(fade.current), []);

  /** Move to the next track that has not failed to load; false if none. */
  const advance = useCallback(() => {
    for (let n = 1; n <= FOREST_SONGS.length; n++) {
      const i = (track + n) % FOREST_SONGS.length;
      if (!failed.current.has(i)) {
        setTrack(i);
        return i !== track;
      }
    }
    return false;
  }, [track]);

  const onError = () => {
    failed.current.add(track);
    if (failed.current.size >= FOREST_SONGS.length) setStatus("unavailable");
    else advance();
  };

  const onEnded = () => {
    // One playable track: loop it. Several: go on to the next.
    if (!advance()) {
      const el = audio.current;
      if (el) {
        el.currentTime = 0;
        void el.play().catch(() => {});
      }
    }
  };

  const toggleMute = () => writeFlag(MUTE_KEY, !muted);
  const leave = () => writeFlag(LEFT_KEY, true);
  const comeBack = () => {
    writeFlag(MUTE_KEY, false);
    writeFlag(LEFT_KEY, false);
  };

  const song = FOREST_SONGS[track]!;
  const hidden = status === "unavailable" || !walking;
  const sounding = status === "playing" && !muted && !left;

  return (
    <>
      <audio ref={audio} src={song.src} preload="none" muted={muted} onEnded={onEnded} onError={onError} />
      <div
        className={cn(
          "absolute right-3 top-20 z-10 transition-opacity duration-500 md:right-10 md:top-24",
          hidden ? "pointer-events-none opacity-0" : "opacity-100",
        )}
        inert={hidden}
      >
        {left ? (
          <button
            type="button"
            onClick={comeBack}
            className="flex min-h-10 items-center gap-2 border-2 border-nzu/25 bg-[#0c1a18]/70 px-3 text-xs font-semibold text-nzu/80 backdrop-blur-md transition-colors hover:border-nzu hover:text-nzu"
          >
            <NoteIcon />
            {s.play}
          </button>
        ) : (
          <div
            role="group"
            aria-label={s.label}
            className="flex items-center gap-2 border-2 border-nzu/15 bg-[#0c1a18]/75 p-1.5 pl-3 backdrop-blur-md"
          >
            <span className={cn("flex items-end gap-0.5", !sounding && "opacity-40")} aria-hidden>
              {[0, 1, 2].map((b) => (
                <span
                  key={b}
                  className={cn("block w-0.5 rounded-full bg-ochre", sounding && "animate-pulse")}
                  style={{ height: `${8 + b * 3}px`, animationDelay: `${b * 180}ms` }}
                />
              ))}
            </span>
            <p className="max-w-[11rem] text-xs leading-tight text-nzu/80">
              <span lang="ig" className="block truncate font-semibold text-nzu">
                {song.title}
              </span>
              <span className="block truncate text-nzu/60">{song.credit}</span>
            </p>
            {status === "blocked" ? (
              <button
                type="button"
                onClick={start}
                className="min-h-9 bg-ochre px-3 text-xs font-bold text-char transition-colors hover:bg-nzu"
              >
                {s.tapToPlay}
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleMute}
                aria-pressed={muted}
                aria-label={muted ? s.unmute : s.mute}
                title={muted ? s.unmute : s.mute}
                className="grid size-9 place-items-center border-2 border-nzu/30 transition-colors hover:border-nzu"
              >
                <SpeakerIcon muted={muted} />
              </button>
            )}
            <button
              type="button"
              onClick={leave}
              aria-label={s.leave}
              title={s.leave}
              className="grid size-9 place-items-center border-2 border-nzu/30 transition-colors hover:border-nzu"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      {muted ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

function NoteIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 text-ochre" fill="none" aria-hidden>
      <path d="M9 18V6l10-2v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
      <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
    </svg>
  );
}
