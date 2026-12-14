import { m } from "#lib/paraglide/messages.js";
import type { RouterOutput } from "#lib/trpc.ts";

export type Order = RouterOutput["public"]["orders"]["queries"]["findById"];
export type OrderStatusValue = Order["status"];
export type OrderPaymentMethod = Order["paymentMethod"];
export type OrdersPage = RouterOutput["public"]["orders"]["queries"]["getPage"];

/** Orders per page of the customer's list, on the server's first page and the browser's next ones. */
export const ORDERS_PAGE_SIZE = 10;

/** Each status's dot and label. */
export const ORDER_STATUS: Record<
  OrderStatusValue,
  { dot: string; label: () => string }
> = {
  PENDING: { dot: "bg-amber-500", label: m.orders_status_PENDING },
  CONTACTED: { dot: "bg-sky-500", label: m.orders_status_CONTACTED },
  CONFIRMED: { dot: "bg-violet-500", label: m.orders_status_CONFIRMED },
  SHIPPED: { dot: "bg-blue-500", label: m.orders_status_SHIPPED },
  DELIVERED: { dot: "bg-green-600", label: m.orders_status_DELIVERED },
  CANCELLED: { dot: "bg-muted-foreground", label: m.orders_status_CANCELLED },
  REFUNDED: { dot: "bg-muted-foreground", label: m.orders_status_REFUNDED },
};

const NEXT_STEP = {
  PENDING: m.orders_nextStep_PENDING,
  CONTACTED: m.orders_nextStep_CONTACTED,
  CONFIRMED: m.orders_nextStep_CONFIRMED,
  SHIPPED: m.orders_nextStep_SHIPPED,
  SHIPPED_COD: m.orders_nextStep_SHIPPED_COD,
  DELIVERED: m.orders_nextStep_DELIVERED,
  CANCELLED: m.orders_nextStep_CANCELLED,
  REFUNDED: m.orders_nextStep_REFUNDED,
};

/** One plain sentence on what happens next, for the order list. */
export function orderNextStep(
  status: OrderStatusValue,
  paymentMethod: OrderPaymentMethod,
) {
  return NEXT_STEP[
    status === "SHIPPED" && paymentMethod === "COD" ? "SHIPPED_COD" : status
  ]();
}

export type TimelineStep = {
  title: string;
  state: "done" | "current" | "upcoming" | "stopped";
  /** shown under the title: a date for reached steps, a short note for the current one */
  detail?: string;
};

const FLOW = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"] as const;

/**
 * Placed, confirmed by the team, shipped, delivered, one step per status. While pending or contacted, the
 * confirmation is the step in progress. Cancelled and refunded orders end the line with their own step.
 */
export function orderTimeline({
  status,
  createdAt,
  updatedAt,
  formatDate,
}: {
  status: OrderStatusValue;
  createdAt: Date;
  updatedAt: Date;
  formatDate: (date: Date) => string;
}): TimelineStep[] {
  const placed: TimelineStep = {
    title: m.orders_timeline_placed(),
    state: "done",
    detail: formatDate(createdAt),
  };
  const updated = formatDate(updatedAt);

  if (status === "CANCELLED") {
    return [
      placed,
      { title: m.orders_timeline_cancelled(), state: "stopped", detail: updated },
    ];
  }

  const reached =
    status === "REFUNDED"
      ? FLOW.length - 1
      : status === "CONTACTED"
        ? 0
        : FLOW.indexOf(status);

  const steps: TimelineStep[] = [
    placed,
    {
      title: m.orders_timeline_confirmed(),
      state: reached === 0 ? "current" : "done",
      detail:
        reached === 0
          ? status === "CONTACTED"
            ? m.orders_timeline_contactedDetail()
            : m.orders_timeline_confirmedDetail()
          : status === "CONFIRMED"
            ? updated
            : undefined,
    },
    {
      title: m.orders_timeline_shipped(),
      state: reached === 2 ? "current" : reached > 2 ? "done" : "upcoming",
      detail: reached === 2 ? m.orders_timeline_shippedDetail() : undefined,
    },
    {
      title: m.orders_timeline_delivered(),
      state: reached === 3 ? "done" : "upcoming",
      detail: status === "DELIVERED" ? updated : undefined,
    },
  ];

  if (status === "REFUNDED") {
    steps.push({
      title: m.orders_timeline_refunded(),
      state: "done",
      detail: updated,
    });
  }

  return steps;
}

export const TIMELINE_STATE = {
  done: m.orders_timeline_state_done,
  current: m.orders_timeline_state_current,
  upcoming: m.orders_timeline_state_upcoming,
  stopped: m.orders_timeline_state_stopped,
};

export const PAYMENT_METHODS = {
  COD: {
    title: m.orders_details_cashOnDelivery,
    body: m.orders_details_codNote,
  },
  ONLINE: {
    title: m.orders_details_onlinePayment,
    body: m.orders_details_onlineNote,
  },
} satisfies Record<
  OrderPaymentMethod,
  { title: () => string; body: () => string }
>;

const STEPS = {
  whatsapp: {
    title: m.orders_steps_whatsapp_title,
    body: m.orders_steps_whatsapp_body,
  },
  ...PAYMENT_METHODS,
  cashBalance: {
    title: m.orders_details_cashOnDelivery,
    body: m.orders_nextStep_SHIPPED_COD,
  },
  checkGear: {
    title: m.orders_steps_checkGear_title,
    body: m.orders_steps_checkGear_body,
  },
};
type NextStep = keyof typeof STEPS;

/** The numbered steps, or the one sentence an order that's over gets. */
export function nextSteps(
  order: Pick<Order, "status" | "paymentMethod">,
): { title: string; body: string }[] | string {
  const { paymentMethod } = order;
  const steps = (keys: NextStep[]) =>
    keys.map((key) => ({ title: STEPS[key].title(), body: STEPS[key].body() }));

  switch (order.status) {
    case "PENDING":
    case "CONTACTED":
      return steps(["whatsapp", paymentMethod]);
    case "CONFIRMED":
      return steps([paymentMethod, "checkGear"]);
    case "SHIPPED":
      return steps(
        paymentMethod === "COD"
          ? ["cashBalance", "checkGear"]
          : ["checkGear"],
      );
    case "DELIVERED":
      return steps(["checkGear"]);
    case "CANCELLED":
      return m.orders_steps_cancelled();
    case "REFUNDED":
      return m.orders_steps_refunded();
  }
}
