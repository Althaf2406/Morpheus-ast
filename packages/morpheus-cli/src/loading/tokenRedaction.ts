const MASK = "***";

/**
 * Replaces every occurrence of `secret` in `text` with `***`.
 * An undefined or empty secret leaves the text unchanged.
 */
export function redact(text: string, secret: string | undefined): string {
  if (secret === undefined || secret.length === 0) {
    return text;
  }
  return text.split(secret).join(MASK);
}
