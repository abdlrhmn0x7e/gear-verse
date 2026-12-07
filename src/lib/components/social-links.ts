import {
  socialHosts,
  type SocialField,
  type StoreSettings,
} from "#lib/schemas/entities/store-settings.ts";

export type SocialLink = { field: SocialField; url: string; label: string };

/** In the order they show. */
const ORDER: SocialField[] = [
  "instagramUrl",
  "facebookUrl",
  "tiktokUrl",
  "xUrl",
  "youtubeUrl",
  "discordUrl",
];

/** The social links the store has filled in, picked on the server so the settings' schema stays out of the browser. */
export function pickSocialLinks(settings: StoreSettings): SocialLink[] {
  return ORDER.flatMap((field) => {
    const url = settings[field];
    return url ? [{ field, url, label: socialHosts[field].label }] : [];
  });
}
