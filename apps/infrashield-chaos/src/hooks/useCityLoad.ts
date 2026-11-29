import { useEffect } from "react";
import type { CandidateFile, CyberCityLayout, InfraShieldAdapter, LoadOutcome } from "../adapter";
import { useRepoParam } from "./useRepoParam.ts";
import { useRepoSwitch } from "./useRepoSwitch.ts";
import type { RepoSwitch } from "./useRepoSwitch.ts";
export interface CityLoad {
  readonly repo: RepoSwitch;
  /** The `?repo=` value waiting to be loaded, if any. */
  readonly pendingRepo: string | null;
  readonly error: string | null;
  readonly onLoad: (candidates: readonly CandidateFile[]) => Promise<LoadOutcome>;
  readonly onLoadGitHub: (ref: string) => Promise<LoadOutcome>;
  readonly onClose: () => void;
  /** Leaves a loaded repository and closes the dialog. */
  readonly onBack: () => void;
}
/** Load dialog state plus the `?repo=` address-bar link, wired to one repository switch. */
export function useCityLoad(
  adapter: InfraShieldAdapter,
  onSwitch: (layout: CyberCityLayout) => void,
): CityLoad {
  const repo = useRepoSwitch(adapter, onSwitch);
  const param = useRepoParam(adapter);
  const { openDialog, closeDialog, load, loadGitHub, backToSample } = repo;
  const { pendingRepo, setParam, clearParam, consume } = param;
  useEffect(() => { if (pendingRepo !== null) openDialog(); }, [pendingRepo, openDialog]);
  const onLoad = async (candidates: readonly CandidateFile[]): Promise<LoadOutcome> => {
    const outcome = await load(candidates);
    if (outcome.ok) clearParam();
    return outcome;
  };
  const onLoadGitHub = async (ref: string): Promise<LoadOutcome> => {
    const outcome = await loadGitHub(ref);
    if (outcome.ok) setParam(ref);
    return outcome;
  };
  const onClose = (): void => { closeDialog(); consume(); };
  const onBack = (): void => { backToSample(); clearParam(); };
  return { repo, pendingRepo, error: repo.error ?? param.formatError, onLoad, onLoadGitHub, onClose, onBack };
}
