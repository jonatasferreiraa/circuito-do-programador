"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TechnologyTrackMeta } from "@/lib/technology-track-meta";
import { Icon } from "./Icon";
import { TechnologyCard } from "./TrackCards";

/**
 * Slider horizontal das tecnologias do onboarding no dashboard.
 * Cards compactos, snap, arrastar com mouse e deslizar no mobile.
 * Setas só aparecem quando há o que rolar.
 */
export function MyTechSlider({
  tracks,
  userId,
}: {
  tracks: TechnologyTrackMeta[];
  userId: string | null;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startScroll: number; moved: boolean } | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateArrows = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows, tracks.length]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = viewportRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction * Math.max(240, el.clientWidth * 0.85),
      behavior: reduced ? "auto" : "smooth",
    });
  };

  const showArrows = canPrev || canNext;

  return (
    <>
      <div className="my-tech-slider-head">
        <h2 id="suas-tecnologias">
          <Icon name="code" size={24} /> Suas tecnologias
        </h2>
        {showArrows ? (
          <span className="my-tech-slider-arrows">
            <button
              type="button"
              className="my-tech-slider-arrow"
              aria-label="Ver tecnologias anteriores"
              disabled={!canPrev}
              onClick={() => scrollByPage(-1)}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              className="my-tech-slider-arrow"
              aria-label="Ver próximas tecnologias"
              disabled={!canNext}
              onClick={() => scrollByPage(1)}
            >
              <span aria-hidden="true">→</span>
            </button>
          </span>
        ) : null}
      </div>
      <p className="muted">
        As tecnologias que você marcou no onboarding, cada uma com etapas,
        projeto prático e cursos gratuitos.
      </p>
      <div
        ref={viewportRef}
        className="my-tech-slider"
        role="region"
        aria-label="Suas tecnologias, lista rolável na horizontal"
        tabIndex={0}
        onScroll={updateArrows}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") return;
          const el = viewportRef.current;
          if (!el) return;
          dragRef.current = {
            startX: event.clientX,
            startScroll: el.scrollLeft,
            moved: false,
          };
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          const el = viewportRef.current;
          if (!drag || !el || event.pointerType !== "mouse") return;
          const delta = event.clientX - drag.startX;
          if (Math.abs(delta) > 6) drag.moved = true;
          if (drag.moved) el.scrollLeft = drag.startScroll - delta;
        }}
        onPointerUp={() => {
          // O clique seguinte a um arrastar não abre o card.
          window.setTimeout(() => {
            dragRef.current = null;
          }, 0);
        }}
        onPointerLeave={() => {
          dragRef.current = null;
        }}
        onClickCapture={(event) => {
          if (dragRef.current?.moved) {
            event.preventDefault();
            event.stopPropagation();
            dragRef.current = null;
          }
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {tracks.map((track) => (
          <div className="my-tech-slide" key={track.slug}>
            <TechnologyCard track={track} mine loggedIn compact userId={userId} />
          </div>
        ))}
      </div>
    </>
  );
}
