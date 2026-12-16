"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  TRACK_CATALOG_CATEGORIES,
  filterTrackCatalog,
  groupTrackCatalog,
  homeTrackCatalogEntries,
  trackCatalogEntries,
  type GuidedProgressMap,
} from "@/lib/public-catalog";
import { useFavorites } from "./FavoriteButton";
import { Icon } from "./Icon";
import { SectionHeader } from "./SectionHeader";
import { GuidedTrackCard, TechnologyCard } from "./TrackCards";
import { Button } from "@/components/ui/button";

export { TechnologyCard } from "./TrackCards";

interface HomeTrackCarouselProps {
  selectedSkills: string[];
  loggedIn: boolean;
  userId?: string | null;
  guidedProgress?: GuidedProgressMap;
}

/**
 * Vitrine da home: seleção equilibrada das trilhas em carrossel horizontal
 * contido. Rola sozinho devagar, pausa no hover/foco/toque/arrastar e
 * respeita prefers-reduced-motion. A lista é duplicada só para o loop
 * visual; os clones ficam inertes e fora da árvore de acessibilidade.
 */
export function HomeTrackCarousel({
  selectedSkills,
  loggedIn,
  userId,
  guidedProgress,
}: HomeTrackCarouselProps) {
  const { favorites, toggle: toggleFavorite } = useFavorites(loggedIn ? userId : null);
  const mine = useMemo(() => new Set(selectedSkills), [selectedSkills]);
  const viewportRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef(false);
  const focusRef = useRef(false);
  const pauseUntilRef = useRef(0);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScroll: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.min(now - last, 64);
      last = now;
      const half = viewport.scrollWidth / 2;
      if (half > 0 && viewport.scrollLeft >= half) {
        viewport.scrollLeft -= half;
      }
      const paused =
        reduced.matches ||
        document.hidden ||
        hoverRef.current ||
        focusRef.current ||
        dragRef.current !== null ||
        now < pauseUntilRef.current;
      if (!paused && half > viewport.clientWidth) {
        viewport.scrollLeft += (elapsed / 1000) * 30;
        if (viewport.scrollLeft >= half) viewport.scrollLeft -= half;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const pauseBriefly = (ms = 5000) => {
    pauseUntilRef.current = performance.now() + ms;
  };

  const scrollByPage = (direction: 1 | -1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    pauseBriefly(6000);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const half = viewport.scrollWidth / 2;
    if (direction < 0 && viewport.scrollLeft < viewport.clientWidth * 0.4) {
      viewport.scrollLeft += half;
    }
    viewport.scrollBy({
      left: direction * Math.max(280, viewport.clientWidth * 0.82),
      behavior: reduced ? "auto" : "smooth",
    });
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    pauseBriefly(6000);
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button")) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: viewport.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const viewport = viewportRef.current;
    if (!drag || !viewport || drag.pointerId !== event.pointerId) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 6) {
      drag.moved = true;
      viewport.setPointerCapture?.(event.pointerId);
    }
    if (drag.moved) {
      event.preventDefault();
      viewport.scrollLeft = drag.startScroll - delta;
    }
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    suppressClickRef.current = drag.moved;
    dragRef.current = null;
    pauseBriefly(5000);
  };

  const renderEntry = (entry: (typeof homeTrackCatalogEntries)[number]) =>
    entry.kind === "guided" ? (
      <GuidedTrackCard
        entry={entry}
        loggedIn={loggedIn}
        status={guidedProgress?.[entry.id]?.status}
        progressLabel={guidedProgress?.[entry.id]?.label}
        userId={userId}
        favorites={favorites}
        onToggleFavorite={toggleFavorite}
      />
    ) : (
      <TechnologyCard
        track={entry.track}
        mine={loggedIn && mine.has(entry.track.skill)}
        loggedIn={loggedIn}
        userId={userId}
        favorites={favorites}
        onToggleFavorite={toggleFavorite}
      />
    );

  return (
    <section className="section home-tracks reveal" aria-labelledby="home-trilhas-titulo">
      <div className="home-tracks-head">
        <SectionHeader
          eyebrow="Trilhas da escola"
          icon="trail"
          titleId="home-trilhas-titulo"
          title={
            <>
              Escolha sua próxima <span className="gradient-text">trilha</span>
            </>
          }
          subtitle="29 trilhas no total: 3 guiadas + 26 por tecnologia. Veja a vitrine e entre na sua conta para abrir os cursos."
        />
        <div className="home-tracks-actions">
          <div className="home-tracks-controls" role="group" aria-label="Mover carrossel de trilhas">
            <button
              type="button"
              className="home-tracks-arrow"
              aria-label="Ver trilhas anteriores"
              onClick={() => scrollByPage(-1)}
            >
              ←
            </button>
            <button
              type="button"
              className="home-tracks-arrow"
              aria-label="Ver próximas trilhas"
              onClick={() => scrollByPage(1)}
            >
              →
            </button>
          </div>
          <Button asChild><Link href="/trilhas">
            Ver todas as trilhas
          </Link></Button>
        </div>
      </div>

      <div
        ref={viewportRef}
        className="home-tracks-viewport"
        role="region"
        aria-label="Carrossel de trilhas. Role horizontalmente ou arraste para explorar."
        tabIndex={0}
        onMouseEnter={() => {
          hoverRef.current = true;
        }}
        onMouseLeave={() => {
          hoverRef.current = false;
        }}
        onFocus={() => {
          focusRef.current = true;
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            focusRef.current = false;
          }
        }}
        onTouchStart={() => pauseBriefly(7000)}
        onWheel={() => pauseBriefly(5000)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          if (!suppressClickRef.current) return;
          event.preventDefault();
          event.stopPropagation();
          suppressClickRef.current = false;
        }}
      >
        <div className="home-tracks-track">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="home-tracks-group"
              aria-hidden={copy === 1 || undefined}
              // Clones são só o loop visual: fora do teclado e do leitor de tela.
              inert={copy === 1}
            >
              {homeTrackCatalogEntries.map((entry) => (
                <div key={`${copy}-${entry.id}`} className="home-track-slide">
                  {renderEntry(entry)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="muted small home-tracks-note">
        {loggedIn
          ? "Suas tecnologias e favoritos continuam marcados nos cards."
          : "Você pode comparar as trilhas aqui. Para abrir cursos e missões, entre ou crie sua conta grátis."}
      </p>
    </section>
  );
}

interface AllTracksCatalogProps {
  selectedSkills: string[];
  loggedIn: boolean;
  userId?: string | null;
  guidedProgress?: GuidedProgressMap;
}

/**
 * Catálogo-vitrine da escola: 3 trilhas guiadas + 26 tecnologias, agrupadas
 * por área. Visitante compara os cards; cursos e missões só abrem logado.
 */
export function AllTracksCatalog({
  selectedSkills,
  loggedIn,
  userId,
  guidedProgress,
}: AllTracksCatalogProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [onlyMine, setOnlyMine] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const { favorites, toggle: toggleFavorite } = useFavorites(loggedIn ? userId : null);
  const mine = useMemo(() => new Set(selectedSkills), [selectedSkills]);
  const visible = useMemo(() => {
    const filtered = filterTrackCatalog(trackCatalogEntries, {
      query,
      category,
      onlyMine: loggedIn && onlyMine,
      selectedSkills,
    });
    return loggedIn && onlyFavorites
      ? filtered.filter((entry) => favorites.includes(entry.id))
      : filtered;
  }, [query, category, onlyMine, onlyFavorites, favorites, selectedSkills, loggedIn]);
  const groups = useMemo(() => groupTrackCatalog(visible), [visible]);

  return (
    <section id="catalogo" className="section reveal" aria-labelledby="catalogo-trilhas-titulo">
      <SectionHeader
        headingLevel={1}
        eyebrow="Catálogo completo da escola"
        icon="code"
        titleId="catalogo-trilhas-titulo"
        title={
          <>
            Todas as trilhas para estudar, <span className="gradient-text">em um só lugar</span>
          </>
        }
        subtitle="29 trilhas no total: 3 guiadas + 26 por tecnologia. Compare nível, pré-requisito, etapas e cursos; o conteúdo abre depois do login."
      />

      <div className="catalog-controls tech-controls">
        <div className="catalog-search">
          <label htmlFor="catalogo-trilhas-busca">Buscar trilha ou tecnologia</label>
          <input
            id="catalogo-trilhas-busca"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ex.: JavaScript, Docker, Figma, Python…"
            autoComplete="off"
          />
        </div>
        <div className="catalog-theme">
          <label htmlFor="catalogo-trilhas-area">Área</label>
          <select
            id="catalogo-trilhas-area"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="all">Todas as áreas</option>
            {TRACK_CATALOG_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        {loggedIn ? (
          <div className="catalog-status" role="group" aria-label="Filtrar favoritos">
            <button
              type="button"
              className={`chip${onlyFavorites ? " active" : ""}`}
              aria-pressed={onlyFavorites}
              onClick={() => setOnlyFavorites((value) => !value)}
            >
              <Icon name="heart" size={15} /> Favoritos ({favorites.length})
            </button>
          </div>
        ) : null}
        {loggedIn && selectedSkills.length ? (
          <div className="catalog-status" role="group" aria-label="Filtrar suas tecnologias">
            <button
              type="button"
              className={`chip${onlyMine ? " active" : ""}`}
              aria-pressed={onlyMine}
              onClick={() => setOnlyMine((value) => !value)}
            >
              Minhas tecnologias ({selectedSkills.length})
            </button>
          </div>
        ) : null}
      </div>

      <p className="muted small" role="status">
        {visible.length === trackCatalogEntries.length
          ? `${trackCatalogEntries.length} trilhas no total: 3 guiadas + 26 por tecnologia.`
          : `${visible.length} de ${trackCatalogEntries.length} trilhas com esses filtros.`}
      </p>

      {groups.length ? (
        groups.map((group) => (
          <div key={group.category} className="track-catalog-group">
            <div className="track-catalog-group-head">
              <h3>{group.category}</h3>
              <span>
                {group.entries.length}{" "}
                {group.entries.length === 1 ? "trilha" : "trilhas"}
              </span>
            </div>
            <div className="tech-grid track-catalog-grid">
              {group.entries.map((entry) =>
                entry.kind === "guided" ? (
                  <GuidedTrackCard
                    key={entry.id}
                    entry={entry}
                    loggedIn={loggedIn}
                    status={guidedProgress?.[entry.id]?.status}
                    progressLabel={guidedProgress?.[entry.id]?.label}
                    userId={userId}
                    favorites={favorites}
                    onToggleFavorite={toggleFavorite}
                  />
                ) : (
                  <TechnologyCard
                    key={entry.id}
                    track={entry.track}
                    mine={loggedIn && mine.has(entry.track.skill)}
                    loggedIn={loggedIn}
                    userId={userId}
                    favorites={favorites}
                    onToggleFavorite={toggleFavorite}
                  />
                ),
              )}
            </div>
          </div>
        ))
      ) : (
        <div className="notice catalog-empty" role="status">
          <strong>{onlyFavorites && !favorites.length ? "Nenhum favorito ainda." : "Nenhuma trilha com esses filtros."}</strong>
          <p>{onlyFavorites && !favorites.length ? "Toque no coração de uma trilha para salvá-la aqui. Os favoritos ficam salvos neste navegador, na sua conta." : "Tente outra palavra ou limpe a busca para ver a escola inteira."}</p>
          <Button variant="ghost" type="button" onClick={() => {
              setQuery("");
              setCategory("all");
              setOnlyMine(false);
              setOnlyFavorites(false);
            }}
          >
            Limpar filtros
          </Button>
        </div>
      )}
    </section>
  );
}
