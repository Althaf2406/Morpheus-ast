/**
 * apps/infrashield-chaos/src/adapter/errors.ts
 *
 * The error the adapter throws for misuse (no repository loaded, nothing to roll back, ...).
 */
export class AdapterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdapterError";
  }
}
