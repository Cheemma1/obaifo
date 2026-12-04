"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/i18n/link";
import { useI18n, useLocaleRouter } from "@/i18n/provider";
import { THEME_LABELS, TYPE_LABELS, pad } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { KindMotif } from "@/shared/ui/uli";
import type { WorkSummary } from "@/shared/types";
import { ForestSong } from "./forest-song";
import { activeFor, progressFor } from "./path";

const ForestScene = dynamic(() => import("./forest-scene"), {
  ssr: false,
  loading: () => <ForestLoading />,
});

function ForestLoading() {
  const { t } = useI18n();
  return (
    <div className="flex h-full items-center justify-center bg-[#0c1a18] text-nzu/70">
      <p className="animate-pulse text-sm font-semibold">{t.browse.forest.loading}</p>
    </div>
  );
}

/**
 * The tales page as a walk: a tall section whose scroll drives the camera down
 * the forest path while the canvas stays pinned. The tale being faced is
 * described in plain HTML on top, so it is readable, linkable and focusable;
 * the 3D scene itself is decoration and hidden from assistive tech.
 */
export function ForestWalk({ works }: { works: WorkSummary[] }) {
  const { t, locale } = useI18n();
  const f = t.browse.forest;
  const router = useLocaleRouter();
  const section = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [active, setActive] = useState(-1);
  const [atEnd, setAtEnd] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const count = works.length;

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(!!entry?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = section.current;
      if (!el) return;
      const span = el.offsetHeight - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / span)) : 0;
      progress.current = p;
      setActive(activeFor(p, count));
      setAtEnd(p > 0.985);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [count]);

  const jumpTo = useCallback(
    (i: number) => {
      const el = section.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const span = el.offsetHeight - window.innerHeight;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: top + progressFor(i, count) * span + 1, behavior: reduce ? "auto" : "smooth" });
    },
    [count],
  );

  // Touching the tale you face opens it; touching another walks you to it.
  const onSelect = useCallback(
    (i: number) => {
      if (i === active) router.push(`/stories/${works[i]!.slug}`);
      else jumpTo(i);
    },
    [active, jumpTo, router, works],
  );

  const work = active >= 0 ? works[active] : undefined;

  return (
    <section aria-label={f.label} className="relative bg-[#0c1a18] text-nzu">
      {/* Every tale as a plain list, for screen readers and keyboard users. */}
      <ol className="sr-only">
        {works.map((w) => (
          <li key={w.id}>
            <Link href={`/stories/${w.slug}`}>
              {w.title}
              {w.author ? ` — ${w.author.name}` : ""}
            </Link>
          </li>
        ))}
      </ol>

      <div ref={section} style={{ height: `calc(${count} * 70svh + 130svh)` }}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <div className="absolute inset-0" aria-hidden>
            <ForestScene works={works} progress={progress} active={active} onSelect={onSelect} paused={!onScreen} />
          </div>

          {/* Soft vignette so the overlay text always has contrast. */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgb(6_12_11/0.75))]" aria-hidden />

          {/* Song for the walk: starts once past the gate, stops on leaving the forest. */}
          <ForestSong walking={onScreen && active >= 0} />

          {/* At the gate */}
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 px-5 pt-24 transition-opacity duration-700 md:px-10 md:pt-28",
              active < 0 ? "opacity-100" : "opacity-0",
            )}
          >
            <div className="mx-auto max-w-[90rem]">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ochre">{f.eyebrow}</p>
              <h2 className="display mt-3 max-w-3xl text-[clamp(2.6rem,7vw,5.5rem)]">{f.enterTitle}</h2>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-nzu/80">{f.enterBody}</p>
              <div className="mt-10 flex items-center gap-3 text-sm font-semibold text-nzu/70">
                <span className="relative block h-10 w-6 rounded-full border-2 border-nzu/50">
                  <span className="absolute left-1/2 top-2 block h-2 w-1 -translate-x-1/2 animate-bounce rounded-full bg-ochre" />
                </span>
                {f.scrollHint}
              </div>
            </div>
          </div>

          {/* At the fire */}
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 px-5 pt-24 text-center transition-opacity duration-700 md:pt-28",
              atEnd ? "opacity-100" : "opacity-0",
            )}
          >
            <h2 className="display text-[clamp(2.2rem,5vw,4rem)]">{f.fireTitle}</h2>
            <p className="mx-auto mt-4 max-w-md text-lg text-nzu/80">{f.fireBody}</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: section.current!.offsetTop - 80, behavior: "smooth" })}
              inert={!atEnd}
              className={cn(
                "mt-6 min-h-11 border-2 border-nzu/60 px-5 text-sm font-semibold hover:border-nzu hover:bg-nzu hover:text-char",
                atEnd && "pointer-events-auto",
              )}
            >
              {f.backToGate}
            </button>
          </div>

          {/* Progress rail: one notch per tale */}
          {count > 1 && (
            <nav aria-label={f.railLabel} className="absolute right-4 top-1/2 hidden -translate-y-1/2 md:block">
              <ol className="flex max-h-[60svh] flex-col items-center gap-1 overflow-hidden">
                {works.map((w, i) => (
                  <li key={w.id}>
                    <button
                      type="button"
                      onClick={() => jumpTo(i)}
                      aria-label={f.goTo(w.title)}
                      aria-current={i === active ? "true" : undefined}
                      className="group flex h-3 w-6 items-center justify-center"
                    >
                      <span
                        className={cn(
                          "block h-0.5 transition-all duration-300",
                          i === active ? "w-6 bg-ochre" : "w-3 bg-nzu/40 group-hover:w-5 group-hover:bg-nzu",
                        )}
                      />
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {/* The tale you are facing */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 px-3 pb-3 md:px-10 md:pb-10">
            <div className="mx-auto flex max-w-[90rem]">
              <article
                className={cn(
                  "pointer-events-auto w-full max-w-md border-2 border-nzu/15 bg-[#0c1a18]/75 p-3 backdrop-blur-md transition-all duration-500 ease-[var(--ease-out)] md:max-w-sm md:p-4",
                  work && !atEnd ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0",
                )}
                inert={!work || atEnd}
              >
                {work && (
                  <>
                    <div className="flex items-center justify-between gap-3 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-nzu/60">
                      <span className="flex items-center gap-2 text-ochre">
                        <KindMotif theme={work.theme} className="size-4" strokeWidth={5} />
                        {THEME_LABELS[work.theme][locale]}
                      </span>
                      <span className="tabular-nums">
                        {pad(active + 1)} / {pad(count)}
                      </span>
                    </div>
                    <h3 lang="ig" className="tale mt-1.5 truncate text-lg font-semibold leading-tight md:mt-2 md:whitespace-normal md:text-2xl">
                      {work.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-nzu/70 md:mt-1 md:whitespace-normal">
                      {work.author?.name && <span className="font-medium text-nzu">{work.author.name} · </span>}
                      {TYPE_LABELS[work.type][locale]} · {t.common.minutes(work.minutes)}
                    </p>
                    {work.synopsis && <p className="mt-2 line-clamp-2 max-md:hidden text-xs leading-relaxed text-nzu/75">{work.synopsis}</p>}
                    <div className="mt-3 flex items-center gap-2 md:mt-4">
                      <Link
                        href={`/stories/${work.slug}`}
                        className="inline-flex min-h-10 flex-1 items-center justify-center bg-ochre px-5 text-sm font-bold text-char transition-colors hover:bg-nzu"
                      >
                        {f.read}
                      </Link>
                      <button
                        type="button"
                        onClick={() => jumpTo(active - 1)}
                        disabled={active <= 0}
                        aria-label={f.prev}
                        className="grid size-10 place-items-center border-2 border-nzu/30 transition-colors hover:border-nzu disabled:opacity-30"
                      >
                        <Arrow dir="left" />
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpTo(active + 1)}
                        disabled={active >= count - 1}
                        aria-label={f.next}
                        className="grid size-10 place-items-center border-2 border-nzu/30 transition-colors hover:border-nzu disabled:opacity-30"
                      >
                        <Arrow dir="right" />
                      </button>
                    </div>
                  </>
                )}
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5", dir === "left" && "rotate-180")} fill="none" aria-hidden>
      <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
