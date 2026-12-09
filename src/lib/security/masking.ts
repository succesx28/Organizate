/**
 * Masking helpers for list views, search results and widgets.
 * They work from the stored suffix so no decryption is needed.
 */

const mask_character = "*";
const masked_length = 8;

/** `"34"` → `"******34"`. Always the same width so the real length is not revealed. */
export function mask_document_number(suffix: string): string {
  const visible = suffix.slice(-2);
  return mask_character.repeat(Math.max(masked_length - visible.length, 0)) + visible;
}

/** Last two characters of a normalized document number. */
export function get_document_number_suffix(normalized_document_number: string): string {
  return normalized_document_number.slice(-2);
}
