import type { Component } from "svelte";
import type { SVGAttributes } from "svelte/elements";
import BanknoteIcon from "~icons/lucide/banknote";

export type PayOnDeliveryMethod = {
  name: string;
  /** a line icon for methods without a brand mark (cash) */
  icon?: Component<SVGAttributes<SVGSVGElement>>;
  /** the official mark from /static/payments; its alt is the brand part of the name, so mark + label reads as the full name */
  logo?: { src: string; width: number; height: number; alt: string };
  /** text beside the icon or mark; a mark that already spells the name (InstaPay) has none */
  label?: string;
};

/** The ways customers pay: the shipping fee in advance by InstaPay or wallet, the rest to the courier in cash, InstaPay or wallet. */
export const PAY_ON_DELIVERY_METHODS: readonly PayOnDeliveryMethod[] = [
  { name: "Cash", icon: BanknoteIcon, label: "Cash" },
  {
    name: "InstaPay",
    logo: {
      src: "/payments/instapay.png",
      width: 152,
      height: 96,
      alt: "InstaPay",
    },
  },
  {
    name: "Vodafone Cash",
    logo: {
      src: "/payments/vodafone.svg",
      width: 141,
      height: 35,
      alt: "Vodafone",
    },
    label: "Cash",
  },
  {
    name: "Orange Cash",
    logo: { src: "/payments/orange.svg", width: 20, height: 20, alt: "Orange" },
    label: "Cash",
  },
  {
    name: "e& cash",
    logo: { src: "/payments/eand.svg", width: 530, height: 494, alt: "e&" },
    label: "cash",
  },
];
