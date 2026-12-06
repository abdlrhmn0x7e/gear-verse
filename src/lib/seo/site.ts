import { PUBLIC_APP_URL } from "$app/env/public";

export const SITE_NAME = "Gear Verse";
export const SITE_URL = PUBLIC_APP_URL.replace(/\/+$/, "");

export function absoluteUrl(path: string) {
  return new URL(path, `${SITE_URL}/`).toString();
}
