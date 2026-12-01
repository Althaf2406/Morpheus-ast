import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { INFRA_URL, NECRO_URL } from "../urls";
import { PauseControl } from "./PauseControl";
import "./bodyVideo.css";

export type BodyWorld = "necro" | "infra";

export interface BodyVideoProps {
  readonly world: BodyWorld;
  /** Overrides the prefers-reduced-motion media query (used by tests). */
  readonly reducedMotion?: boolean;
}

interface WorldConfig {
  readonly name: string;
  readonly base: string;
  readonly href: string;
  readonly cta: string;
  readonly alt: string;
}

const WORLDS: Readonly<Record<BodyWorld, WorldConfig>> = {
  necro: {
    name: "Necro Compiler",
    base: "necro",
    href: NECRO_URL,
    cta: "Enter the crypt →",
    alt: "Necro Compiler: a gothic dungeon scene built from a code graph",
  },
  infra: {
    name: "InfraShield",
    base: "infrashield",
    href: INFRA_URL,
    cta: "Open the control room →",
    alt: "InfraShield: a 3D city of services showing blast radius",
  },
};

const NEAR_MARGIN = "200px 0px";

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function BodyVideo({ world, reducedMotion }: BodyVideoProps): ReactElement {
  const cfg = WORLDS[world];
  const reduced = reducedMotion ?? prefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const noObserver = typeof IntersectionObserver === "undefined";
  const [inView, setInView] = useState(noObserver);
  const [near, setNear] = useState(noObserver);
  const [userPaused, setUserPaused] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [hasData, setHasData] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (reduced || typeof IntersectionObserver === "undefined" || el === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (last === undefined) return;
        setInView(last.isIntersecting);
        if (last.isIntersecting) setNear(true);
      },
      { rootMargin: NEAR_MARGIN },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  useEffect(() => {
    const video = videoRef.current;
    if (video === null) return;
    if (near && inView && !userPaused) {
      const result: Promise<void> | undefined = video.play?.();
      result?.catch?.(() => undefined);
    } else {
      video.pause?.();
    }
  }, [near, inView, userPaused]);

  useEffect(() => {
    if (near) videoRef.current?.load?.();
  }, [near]);

  const showVideo = !reduced && !loadFailed;
  const poster = `/previews/${cfg.base}-preview.webp`;
  const onError = (): void => setLoadFailed(true);
  return (
    <div className={`body-video body-video--${world}`} ref={rootRef}>
      {/* The poster always paints first; the video layers above it and never hides it. */}
      <img
        className="body-video-media body-video-poster"
        src={poster}
        alt={cfg.alt}
        width={1280}
        height={720}
        loading="lazy"
      />
      {showVideo && (
        <video
          className="body-video-media body-video-clip"
          data-ready={hasData}
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster={poster}
          aria-label={cfg.alt}
          onLoadedData={() => setHasData(true)}
          onError={onError}
        >
          {near && (
            <>
              <source src={`/previews/${cfg.base}-loop.webm`} type="video/webm" onError={onError} />
              <source src={`/previews/${cfg.base}-loop.mp4`} type="video/mp4" onError={onError} />
            </>
          )}
        </video>
      )}
      <a className={`body-video-cta body-video-cta--${world}`} href={cfg.href}>
        {cfg.cta}
      </a>
      <div className="body-video-pause">
        <PauseControl
          name={cfg.name}
          paused={userPaused}
          reducedMotion={reduced}
          onToggle={() => setUserPaused((p) => !p)}
        />
      </div>
    </div>
  );
}
