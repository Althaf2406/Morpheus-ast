import { GuardedSwitch } from "../../design/components/GuardedSwitch.tsx";
import "../../design/components/guardedSwitch.css";

interface Props {
  readonly isActive: boolean;
  readonly onInject: () => void;
  readonly onReset: () => void;
}

/** Guarded Inject switch while healthy; Reset button while a fault is active. */
export function InjectFaultButton({ isActive, onInject, onReset }: Props) {
  if (isActive) {
    return (
      <button className="is-switch__reset is-label" aria-label="Reset city" onClick={onReset} type="button">
        ✕ Reset City
      </button>
    );
  }
  return <GuardedSwitch label="⚡ Inject Fault" ariaLabel="Inject fault" onFire={onInject} />;
}
