import { useRef, type JSX, type KeyboardEvent } from "react";
import { isNavKey, nextSelectorIndex } from "./faultSelectorNav";
import "./faultSelector.css";

export interface FaultSelectorProps<T extends string> {
  readonly options: readonly T[];
  readonly value: T;
  readonly onChange: (next: T) => void;
  readonly ariaLabel: string;
  /** Optional short visible text per option; the full value stays in aria-label and title. */
  readonly labels?: Readonly<Partial<Record<T, string>>>;
}

// --- Component ---
export function FaultSelector<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  labels,
}: FaultSelectorProps<T>): JSX.Element {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = Math.max(0, options.indexOf(value));

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (!isNavKey(event.key)) return;
    event.preventDefault();
    const next = nextSelectorIndex(current, event.key, options.length);
    const option = options[next];
    if (option === undefined || next === current) return;
    onChange(option);
    refs.current[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={ariaLabel} className="is-selector">
      {options.map((option, index) => (
        <button
          key={option}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type="button"
          role="radio"
          aria-checked={index === current}
          aria-label={option}
          title={option}
          tabIndex={index === current ? 0 : -1}
          className="is-selector__seg is-label"
          onClick={() => onChange(option)}
          onKeyDown={onKeyDown}
        >
          <span className="is-selector__pip" aria-hidden="true" />
          <span className="is-selector__text">{labels?.[option] ?? option}</span>
        </button>
      ))}
    </div>
  );
}
