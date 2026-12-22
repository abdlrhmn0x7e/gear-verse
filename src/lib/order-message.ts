/**
 * The WhatsApp message the team sends to confirm an order. There is one
 * template per payment method and stock situation, edited in the store
 * settings, with `{{placeholder}}` tokens filled in per order.
 */

export const orderMessageGroups = [
  {
    label: "Cash on delivery",
    variants: ["cod", "codBackorder", "codBackorderOnly"],
  },
  {
    label: "InstaPay or mobile wallet",
    variants: ["online", "onlineBackorder", "onlineBackorderOnly"],
  },
] as const;
export type OrderMessageVariant =
  (typeof orderMessageGroups)[number]["variants"][number];
export type OrderMessageTemplates = Record<OrderMessageVariant, string>;

const stockOnly = {
  label: "In stock",
  description: "All items are in stock.",
};
const mixed = {
  label: "Mixed",
  description:
    "Some units are in stock and the rest are on backorder. A single item can appear in both lists.",
};
const backorderOnly = {
  label: "Backorder only",
  description: "Every item is on backorder. There are no in-stock items.",
};
export const orderMessageVariantLabels = {
  cod: stockOnly,
  codBackorder: mixed,
  codBackorderOnly: backorderOnly,
  online: stockOnly,
  onlineBackorder: mixed,
  onlineBackorderOnly: backorderOnly,
} satisfies Record<OrderMessageVariant, { label: string; description: string }>;

export const orderMessagePlaceholders = [
  {
    key: "items",
    label: "Items",
    sample:
      "• 1x TANGZU WanerSG II Red Lion 3.5mm with mic\n• 1x Moondrop Chu II",
  },
  {
    key: "in_stock_items",
    label: "In-stock items",
    sample: "• 1x TANGZU WanerSG II Red Lion 3.5mm with mic",
  },
  {
    key: "backordered_items",
    label: "Backordered items",
    sample: "• 1x Moondrop Chu II",
  },
  { key: "name", label: "Name", sample: "Mohamed Ahmed" },
  { key: "phone", label: "Phone", sample: "+201125117663" },
  {
    key: "address",
    label: "Address",
    sample:
      "145 محور طه حسين، التجمع الأول، مبنى 145، الدور 3، شقة 7، مدينة القاهرة الجديدة، القاهرة، أمام أكاديمية الشرطة",
  },
  { key: "shipping_fee", label: "Shipping fee", sample: "125" },
  { key: "subtotal", label: "Total excluding shipping", sample: "1,450" },
  { key: "total", label: "Total including shipping", sample: "1,575" },
  { key: "order_id", label: "Order number", sample: "1042" },
] as const;
export type OrderMessagePlaceholder =
  (typeof orderMessagePlaceholders)[number]["key"];
export type OrderMessageValues = Record<OrderMessagePlaceholder, string>;

const sampleValues = Object.fromEntries(
  orderMessagePlaceholders.map(({ key, sample }) => [key, sample]),
) as OrderMessageValues;

export function orderMessageSampleValues(
  variant: OrderMessageVariant,
): OrderMessageValues {
  const type = orderMessageVariantLabels[variant];
  return {
    ...sampleValues,
    in_stock_items:
      type === stockOnly
        ? sampleValues.items
        : type === mixed
          ? sampleValues.in_stock_items
          : "",
    backordered_items:
      type === backorderOnly
        ? sampleValues.items
        : type === mixed
          ? sampleValues.backordered_items
          : "",
  };
}

/** `{{key}}`; a key outside the placeholder list is left as typed. */
export const PLACEHOLDER_PATTERN = /\{\{(\w+)\}\}/g;

export function isOrderMessagePlaceholder(
  key: string,
): key is OrderMessagePlaceholder {
  return orderMessagePlaceholders.some(
    (placeholder) => placeholder.key === key,
  );
}

export function renderOrderMessage(
  template: string,
  values: OrderMessageValues,
) {
  return template.replace(PLACEHOLDER_PATTERN, (token, key: string) =>
    isOrderMessagePlaceholder(key) ? values[key] : token,
  );
}

type MessageLine = {
  title: string;
  quantity: number;
  /** units sourced for the order, not taken from stock */
  backorderedQuantity: number;
};

/**
 * The three item lists a message can show: every line, the units taken from
 * stock, and the units sourced for the order. A line that is partly
 * backordered shows in both of the last two with its own count.
 */
export function orderMessageItems(lines: MessageLine[]) {
  const list = (pick: (line: MessageLine) => number) =>
    lines
      .filter((line) => pick(line) > 0)
      .map((line) => `• ${pick(line)}x ${line.title}`)
      .join("\n");

  return {
    items: list((line) => line.quantity),
    in_stock_items: list((line) => line.quantity - line.backorderedQuantity),
    backordered_items: list((line) => line.backorderedQuantity),
  };
}

export function orderMessageVariant(
  paymentMethod: "COD" | "ONLINE",
  { in_stock_items, backordered_items }: ReturnType<typeof orderMessageItems>,
): OrderMessageVariant {
  const base = paymentMethod === "COD" ? "cod" : "online";
  if (!backordered_items) return base;
  return in_stock_items ? `${base}Backorder` : `${base}BackorderOnly`;
}

export function orderMessageAmounts(total: number, shippingFee: number | null) {
  return {
    shipping_fee: shippingFee?.toString() ?? "",
    subtotal: (total - (shippingFee ?? 0)).toLocaleString("en"),
    total: total.toLocaleString("en"),
  };
}

const intro = `السلام عليكم،
بتواصل مع حضرتك من Gear Verse لتأكيد أوردر:`;
const greeting = intro + "\n\n{{items}}";
const available = "المنتجات المتوفرة في المخزن:\n{{in_stock_items}}";
const waiting = "المنتجات اللي بالطلب:\n{{backordered_items}}";
const timing = "هنبلغ حضرتك بميعاد التوصيل المتوقع.";
const mixedGreeting = [intro, available, waiting, timing].join("\n\n");
const backorderGreeting = [intro, waiting, timing].join("\n\n");

const customer = `

الاسم: {{name}}
رقم الموبايل: {{phone}}
العنوان: {{address}}`;

/** Orders that predate fixed fees have no recorded amount to request. */
export const legacyOrderConfirmation = greeting + customer;

const shippingFee = `

هستأذنك تحول مصاريف الشحن فقط {{shipping_fee}}ج على إنستا باي 01060902778 لتأكيد الأوردر.`;

const cash = shippingFee + " والباقي كاش للمندوب عند الاستلام.";
const transfer = `

إجمالي الطلب شامل الشحن {{total}}ج. برجاء تحويل المبلغ بالكامل عن طريق إنستا باي أو محفظة موبايل قبل الشحن.`;

export const defaultOrderMessageTemplates: OrderMessageTemplates = {
  cod: greeting + customer + cash,
  codBackorder: mixedGreeting + customer + cash,
  codBackorderOnly: backorderGreeting + customer + cash,
  online: greeting + customer + transfer,
  onlineBackorder: mixedGreeting + customer + transfer,
  onlineBackorderOnly: backorderGreeting + customer + transfer,
};

/** Update saved copies of the old payment instructions while keeping the store's custom backorder message. */
export function withDefaultTemplates(
  saved: Partial<OrderMessageTemplates> | null | undefined,
): OrderMessageTemplates {
  const templates = { ...defaultOrderMessageTemplates, ...saved };
  const update = (text: string, payment: string) => {
    if (text.endsWith(customer + shippingFee)) {
      return text.slice(0, -shippingFee.length) + payment;
    }
    return text.endsWith(customer) ? text + payment : text;
  };
  // Older settings had one custom backorder message per payment method.
  // Keep payment instructions intact when splitting its stock lists on first load.
  function split(method: "cod" | "online", payment: string) {
    const mixedKey = `${method}Backorder` as const;
    const onlyKey = `${method}BackorderOnly` as const;
    if (saved?.[onlyKey] !== undefined || !saved?.[mixedKey]) {
      return { both: templates[mixedKey], only: templates[onlyKey] };
    }
    const previous = update(saved[mixedKey], payment);
    const both =
      previous.includes("{{in_stock_items}}") || previous.includes("{{items}}")
        ? previous
        : previous.replace(
            "{{backordered_items}}",
            available + "\n\n" + waiting,
          );
    const only = previous
      .replace(
        /^(?:[^{}\n]*[:：]\s*\n)?[ \t]*\{\{in_stock_items\}\}[ \t]*(?:\n+|$)/gm,
        "",
      )
      .replaceAll("{{in_stock_items}}", "")
      .trim();
    return { both, only };
  }
  const cod = split("cod", cash);
  const online = split("online", transfer);
  return {
    cod: update(templates.cod, cash),
    codBackorder: cod.both,
    codBackorderOnly: cod.only || defaultOrderMessageTemplates.codBackorderOnly,
    online: update(templates.online, transfer),
    onlineBackorder: online.both,
    onlineBackorderOnly:
      online.only || defaultOrderMessageTemplates.onlineBackorderOnly,
  };
}
