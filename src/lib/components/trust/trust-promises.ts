import type { Component } from "svelte";
import type { SVGAttributes } from "svelte/elements";
import BadgeCheckIcon from "~icons/lucide/badge-check";
import BanknoteIcon from "~icons/lucide/banknote";
import TruckIcon from "~icons/lucide/truck";
import { m } from "#lib/paraglide/messages.js";

export type TrustPromise = {
  id: "delivery" | "originals" | "cod";
  icon: Component<SVGAttributes<SVGSVGElement>>;
  title: () => string;
  /** the panels' title; the cart's compact list keeps `title` */
  panelTitle: () => string;
  description: () => string;
};

/** The promises the store already makes, shown on the home page, product pages and in the cart. */
export const TRUST_PROMISES: readonly TrustPromise[] = [
  {
    id: "delivery",
    icon: TruckIcon,
    title: m.common_trust_delivery_title,
    panelTitle: m.common_trust_delivery_title,
    description: m.common_trust_delivery_description,
  },
  {
    id: "originals",
    icon: BadgeCheckIcon,
    title: m.common_trust_originals_title,
    // the panels say "Verified products"; the cart's compact list keeps "Originals only"
    panelTitle: m.common_trust_originals_panelTitle,
    description: m.common_trust_originals_description,
  },
  {
    id: "cod",
    icon: BanknoteIcon,
    title: m.common_trust_cod_title,
    panelTitle: m.common_trust_cod_title,
    description: m.common_trust_cod_description,
  },
];
