import type { UpdateStoreSettingsFormValues } from "#lib/schemas/entities/store-settings.ts";
import type { RouterOutput } from "#lib/trpc.ts";

export type Settings = RouterOutput["admin"]["settings"]["queries"]["get"];

/** Saved values as the inputs hold them: empty strings for nothing set. */
export function toFormValues(
  settings: Settings,
): UpdateStoreSettingsFormValues {
  return {
    whatsappNumber: settings.whatsappNumber ?? "",
    instagramUrl: settings.instagramUrl ?? "",
    facebookUrl: settings.facebookUrl ?? "",
    tiktokUrl: settings.tiktokUrl ?? "",
    discordUrl: settings.discordUrl ?? "",
    xUrl: settings.xUrl ?? "",
    youtubeUrl: settings.youtubeUrl ?? "",
    googleReviewUrl: settings.googleReviewUrl ?? "",
    lowStockThreshold: settings.lowStockThreshold,
    orderNotificationEmails: settings.orderNotificationEmails.join("\n"),
    orderMessageTemplates: settings.orderMessageTemplates,
    reviewMessageTemplates: settings.reviewMessageTemplates,
  };
}
