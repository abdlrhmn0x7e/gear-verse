import { getLocale } from "#lib/paraglide/runtime.js";

// shortcut: the catalogs in messages/ are not ported yet, so primitives carry the one label they need; move it to a
// `common_close` message when the catalogs land
export function closeLabel() {
  return getLocale() === "ar" ? "اقفل" : "Close";
}

export function imageErrorLabel() {
  return getLocale() === "ar" ? "معرفناش نحمّل الصورة" : "Failed to load image";
}
