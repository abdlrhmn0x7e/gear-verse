import type { Component } from "svelte";
import type { SVGAttributes } from "svelte/elements";
import BadgeCheckIcon from "~icons/lucide/badge-check";
import BanknoteIcon from "~icons/lucide/banknote";
import TruckIcon from "~icons/lucide/truck";
import { m } from "#lib/paraglide/messages.js";
import { BACKORDER_LEAD_DAYS } from "#lib/utils/cart-stock.ts";

export type TrustPromise = {
  id: "delivery" | "originals" | "cod";
  icon: Component<SVGAttributes<SVGSVGElement>>;
  title: () => string;
  /** the panels' title; the cart's compact list keeps `title` */
  panelTitle: () => string;
  description: () => string;
};

/** The promises the store already makes, shown on the home page, product pages and in the cart. */
export const TRUST_PROMISES = [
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
] as const satisfies readonly TrustPromise[];

const backorderDeliveryTitle = () =>
  m.common_trust_delivery_backorderTitle({ days: BACKORDER_LEAD_DAYS });

/** The delivery promise for a product that is out of stock and sourced on backorder. */
export const BACKORDER_DELIVERY_PROMISE: TrustPromise = {
  ...TRUST_PROMISES[0],
  title: backorderDeliveryTitle,
  panelTitle: backorderDeliveryTitle,
};

export const COMING_SOON_DELIVERY: TrustPromise = {
  ...TRUST_PROMISES[0],
  title: m.products_stock_comingSoon,
  panelTitle: m.products_stock_comingSoon,
  description: m.products_stock_comingSoonNote,
};
