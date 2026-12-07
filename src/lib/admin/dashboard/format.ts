/**
 * The dashboard's words and numbers, as the Next.js dashboard wrote them. Every formatter here names its locale and
 * time zone, so the Worker (UTC) and the browser render the same text.
 */
import { oneOf } from "#lib/query-params.ts";
import type { DashboardRange } from "#server/application/helpers/dashboard-range.ts";

// spelled out because the server module can't reach the browser; the type keeps the two lists in step
export const ranges = [
  "today",
  "7d",
  "30d",
] as const satisfies readonly DashboardRange[];

/** The dashboard's URL state: `?range=`, 7 days when absent, as in the Next.js admin. */
export const dashboardQuery = { range: oneOf(ranges).default("7d") };

export const rangeLabels: Record<DashboardRange, string> = {
  today: "Today",
  "7d": "7 days",
  "30d": "30 days",
};

/** What a period is compared with, worded for "vs …". */
export const previousPeriodLabels: Record<DashboardRange, string> = {
  today: "yesterday by this time",
  "7d": "the previous 7 days",
  "30d": "the previous 30 days",
};

/** The panel names for a range: "in the last 7 days". */
export const periodLabels: Record<DashboardRange, string> = {
  today: "today",
  "7d": "in the last 7 days",
  "30d": "in the last 30 days",
};

const HOUR_MS = 60 * 60 * 1000;

/** A pending order this old has waited too long for its confirmation call. */
export const OVERDUE_AFTER_MS = 24 * HOUR_MS;

export function isOverdue(createdAt: Date, now: Date = new Date()) {
  return now.getTime() - createdAt.getTime() > OVERDUE_AFTER_MS;
}

/** How long ago, in the largest whole unit that fits: "12m", "5h", "3d". */
export function formatAge(createdAt: Date, now: Date = new Date()) {
  const ms = Math.max(0, now.getTime() - createdAt.getTime());
  const minutes = Math.floor(ms / 60_000);

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h`;

  return `${Math.floor(hours / 24)}d`;
}

export function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

const moneyFormatter = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
  maximumFractionDigits: 0,
});

/** Whole pounds: "EGP 4,250". Prices are stored in whole pounds. */
export function formatMoney(amount: number) {
  return moneyFormatter.format(amount);
}

/** A count as the dashboard writes it: "1,204". */
export function formatCount(count: number) {
  return count.toLocaleString("en-EG");
}

/** A tel: link that keeps the leading plus of an international number. */
export function telLink(phone: string) {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}

/** "KAFR_EL_SHEIKH" → "Kafr El Sheikh". */
export function formatGovernorate(governorate: string) {
  return governorate
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const cairoHourFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  hourCycle: "h23",
  timeZone: "Africa/Cairo",
});

/** Good morning until noon, afternoon until 5pm, evening after, on Cairo's clock. */
export function greetingFor(date: Date) {
  const hour = Number(cairoHourFormatter.format(date));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** The half of the greeting that says how many orders wait for a confirmation call. */
export function waitingSummary(count: number) {
  if (count === 0) return "You're all caught up.";
  return count === 1
    ? "1 order is waiting for you."
    : `${formatCount(count)} orders are waiting for you.`;
}

const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const shortDayFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/**
 * Labels for the server's bucket keys, which are already on Cairo's clock: "2026-10-18" is a day, "2026-10-18T14" an
 * hour of it. They are read back as UTC so the viewer's own time zone can't shift them a day.
 */
export function bucketLabel(key: string, style: "long" | "short" = "long") {
  const [day, hour] = key.split("T");
  if (hour !== undefined) {
    const time = `${hour}:00`;
    return style === "long"
      ? `${time} to ${String(Number(hour) + 1).padStart(2, "0")}:00`
      : hour;
  }

  const date = new Date(`${day}T00:00:00Z`);
  return (style === "long" ? dayFormatter : shortDayFormatter).format(date);
}

/** Which buckets get a label under the chart's axis, so the labels never crowd. */
export function labelEvery(count: number) {
  if (count <= 7) return 1;
  if (count <= 24) return 3;
  return 5;
}

/** The short label under the axis for bucket `index` of `count`, or "" where the axis skips one. */
export function axisLabel(key: string, index: number, count: number) {
  const every = labelEvery(count);
  return index % every === 0 || (every === 1 && index === count - 1)
    ? bucketLabel(key, "short")
    : "";
}
