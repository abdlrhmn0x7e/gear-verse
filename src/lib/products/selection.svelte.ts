import { createContext } from "svelte";
import { getStockState, type StockState } from "./stock.ts";

export type SelectableVariant = {
  id: number;
  overridePrice: number | null;
  thumbnailUrl: string | null;
  stock: number;
  /** option name to the value this variant has for it */
  options: Record<string, { value: string }>;
};

export type SelectableProduct = {
  price: number;
  /** the product's own stock, used when it has no variants */
  stock: number | null;
  allowBackorder: boolean;
  variants: SelectableVariant[];
  /** the product's options and their values, in the admin's order */
  options: { name: string; values: string[] }[];
};

const keyOf = (values: string[]) => values.join("\u0000");

/**
 * What the shopper is about to buy: one value per option, the variant those values name, and that variant's price
 * and stock. A product without variants has no options, so its price and stock are the product's own.
 */
export class ProductSelection {
  /** the options in the admin's order, keeping only the values a live variant has */
  readonly options: { name: string; values: string[] }[];
  /** the chosen value of each option, in the order of `options` */
  values: string[] = $state([]);

  readonly #product: SelectableProduct;
  readonly #variants: Map<string, SelectableVariant>;

  constructor(product: SelectableProduct) {
    this.#product = product;
    const { variants } = product;
    this.options = product.options
      .map(({ name, values }) => ({
        name,
        values: values.filter((value) =>
          variants.some((variant) => variant.options[name]?.value === value),
        ),
      }))
      .filter((option) => option.values.length > 0);
    this.#variants = new Map(
      variants.map((variant) => [
        keyOf(
          this.options.map(({ name }) => variant.options[name]?.value ?? ""),
        ),
        variant,
      ]),
    );

    // opens on the first variant in stock, else the first variant
    const initial = variants.find((v) => v.stock > 0) ?? variants[0];
    this.values = this.options.map(
      ({ name, values }) => initial?.options[name]?.value ?? values[0]!,
    );
  }

  get variants() {
    return this.#product.variants;
  }

  get hasVariants() {
    return this.#product.variants.length > 0;
  }

  /** null when the product has no variants, or the chosen values match none */
  readonly variant = $derived.by(
    (): SelectableVariant | null =>
      this.#variants.get(keyOf(this.values)) ?? null,
  );

  readonly price = $derived.by(
    () => this.variant?.overridePrice ?? this.#product.price,
  );

  readonly stock = $derived.by((): StockState => {
    const { allowBackorder } = this.#product;
    if (!this.hasVariants) {
      return getStockState(this.#product.stock ?? 0, allowBackorder);
    }
    if (!this.variant) return { kind: "unselected" };
    return getStockState(this.variant.stock, allowBackorder);
  });

  select(optionIndex: number, value: string) {
    this.values[optionIndex] = value;
  }
}

/** Set by ProductDetails; the gallery, price, stock and buy buttons under it read the same selection. */
export const [getProductSelection, setProductSelection, hasProductSelection] =
  createContext<ProductSelection>();
