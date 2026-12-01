import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { CLI_COMMAND, CLI_RESULT_LINES } from "./specimenData";
import "./cliBand.css";

export interface CliBandProps {
  /** Overrides the prefers-reduced-motion media query (used by tests). */
  readonly reducedMotion?: boolean;
  /** Milliseconds between typed characters. */
  readonly charIntervalMs?: number;
}

const DEFAULT_CHAR_INTERVAL_MS = 45;

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function CliBand({ reducedMotion, charIntervalMs = DEFAULT_CHAR_INTERVAL_MS }: CliBandProps): ReactElement {
  const reduced = reducedMotion ?? prefersReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  const hasStarted = useRef(false);
  const [started, setStarted] = useState(false);
  const [typedLength, setTypedLength] = useState(reduced ? CLI_COMMAND.length : 0);

  useEffect(() => {
    if (reduced) return;
    const el = rootRef.current;
    if (typeof IntersectionObserver === "undefined" || el === null) {
      hasStarted.current = true;
      setStarted(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (hasStarted.current) return;
      if (entries.some((entry) => entry.isIntersecting)) {
        hasStarted.current = true;
        setStarted(true);
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  useEffect(() => {
    if (reduced || !started) return;
    const timer = setInterval(() => {
      setTypedLength((n) => {
        const next = Math.min(n + 1, CLI_COMMAND.length);
        if (next === CLI_COMMAND.length) clearInterval(timer);
        return next;
      });
    }, charIntervalMs);
    return () => clearInterval(timer);
  }, [reduced, started, charIntervalMs]);

  const done = typedLength >= CLI_COMMAND.length;

  return (
    <section id="cli-band" className="cli-band" ref={rootRef} aria-label="Body 3 · morpheus CLI">
      <p className="cli-band-label">Body 3 · morpheus CLI</p>
      <p className="cli-band-command">
        <span aria-hidden="true">
          <span className="cli-band-prompt">$ </span>
          {CLI_COMMAND.slice(0, typedLength)}
        </span>
        <span className="cli-band-sr">{CLI_COMMAND}</span>
      </p>
      <ul className="cli-band-results" data-done={done ? "true" : "false"}>
        {CLI_RESULT_LINES.map((line) => (
          <li key={line.text} className="cli-band-line">{line.text}</li>
        ))}
      </ul>
    </section>
  );
}
