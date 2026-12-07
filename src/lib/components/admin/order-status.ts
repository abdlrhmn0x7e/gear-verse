import BadgeCheckIcon from "~icons/lucide/badge-check";
import BanknoteArrowDownIcon from "~icons/lucide/banknote-arrow-down";
import CircleCheckIcon from "~icons/lucide/circle-check";
import CircleXIcon from "~icons/lucide/circle-x";
import ClockFadingIcon from "~icons/lucide/clock-fading";
import MessageCircleIcon from "~icons/lucide/message-circle";
import TruckIcon from "~icons/lucide/truck";

export const orderStatuses = [
  "PENDING",
  "CONTACTED",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "REFUNDED",
  "CANCELLED",
] as const;

export type OrderStatusValue = (typeof orderStatuses)[number];

export const orderStatusMap = {
  PENDING: { icon: ClockFadingIcon, label: "Pending", variant: "warning" },
  CONTACTED: {
    icon: MessageCircleIcon,
    label: "Contacted",
    variant: "secondary",
  },
  CONFIRMED: { icon: BadgeCheckIcon, label: "Confirmed", variant: "brand" },
  SHIPPED: { icon: TruckIcon, label: "Shipped", variant: "info" },
  DELIVERED: { icon: CircleCheckIcon, label: "Delivered", variant: "success" },
  REFUNDED: {
    icon: BanknoteArrowDownIcon,
    label: "Refunded",
    variant: "error",
  },
  CANCELLED: { icon: CircleXIcon, label: "Cancelled", variant: "error" },
} as const;

/** The one step forward from each status, and what the button that takes it says. Final statuses have none. */
export const nextOrderStatus: Partial<
  Record<OrderStatusValue, { status: OrderStatusValue; action: string }>
> = {
  PENDING: { status: "CONTACTED", action: "Mark contacted" },
  CONTACTED: { status: "CONFIRMED", action: "Confirm" },
  CONFIRMED: { status: "SHIPPED", action: "Ship" },
  SHIPPED: { status: "DELIVERED", action: "Deliver" },
};
