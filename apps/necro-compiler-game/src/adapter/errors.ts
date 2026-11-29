/**
 * apps/necro-compiler-game/src/adapter/errors.ts
 *
 * Error type thrown by the adapter and its helpers.
 */

export class NecroAdapterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NecroAdapterError";
  }
}
