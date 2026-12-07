import type { ArabicStatus } from "#lib/arabic.ts";

export const arabicStatusBadges = {
  missing: { variant: "outline", label: "Missing" },
  draft: { variant: "warning", label: "Draft" },
  reviewed: { variant: "success", label: "Reviewed" },
} as const satisfies Record<ArabicStatus, unknown>;

export const arabicStatusLabels = {
  missing: "Arabic missing",
  draft: "Arabic draft, not reviewed yet",
  reviewed: "Arabic reviewed",
} as const satisfies Record<ArabicStatus, string>;
