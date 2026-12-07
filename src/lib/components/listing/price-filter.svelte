<script lang="ts" module>
  export type PriceRange = { min: number; max: number };

  const PRICE_MAX = 99999;
  const PRICE_STEP = 50;

  /** Bounds the slider to the live products' prices, rounded out to the step, so each pixel moves a useful amount. */
  function getPriceBounds(range: PriceRange | null) {
    if (!range) return { lo: 0, hi: PRICE_MAX };
    const lo = Math.floor(range.min / PRICE_STEP) * PRICE_STEP;
    const hi = Math.max(
      Math.ceil(range.max / PRICE_STEP) * PRICE_STEP,
      lo + PRICE_STEP,
    );
    return { lo, hi };
  }
</script>

<script lang="ts">
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import { Slider } from "#lib/components/ui/slider/index.ts";
  import { m } from "#lib/paraglide/messages.js";

  let {
    range,
    minPrice,
    maxPrice,
    onChange,
  }: {
    range: PriceRange | null;
    minPrice: number | null;
    maxPrice: number | null;
    /** null for a bound at the end of the range; `drag` while the slider moves */
    onChange: (
      minPrice: number | null,
      maxPrice: number | null,
      drag: boolean,
    ) => void;
  } = $props();

  const { lo, hi } = $derived(getPriceBounds(range));
  const clamp = (value: number) => Math.min(hi, Math.max(lo, value));
  const min = $derived(clamp(minPrice ?? lo));
  const max = $derived(clamp(maxPrice ?? hi));

  // the slider's own copy, so a thumb pushed into the other is held a step apart even when the URL doesn't change
  let sliderValue = $derived([min, max]);

  function slide([nextMin = lo, nextMax = hi]: number[]) {
    if (nextMax - nextMin < PRICE_STEP) {
      if (nextMin !== min) nextMin = nextMax - PRICE_STEP;
      else nextMax = nextMin + PRICE_STEP;
    }
    sliderValue = [nextMin, nextMax];
    setPrice(nextMin, nextMax, true);
  }

  // a bound at the end of the range is no filter at all, so it leaves the URL
  function setPrice(nextMin: number, nextMax: number, drag = false) {
    onChange(
      nextMin <= lo ? null : nextMin,
      nextMax >= hi ? null : nextMax,
      drag,
    );
  }
</script>

{#snippet priceInput(
  label: string,
  value: number,
  onCommit: (value: number) => void,
)}
  <!-- a typed price applies on Enter or when the field loses focus, not on every keystroke -->
  {@const commit = (input: HTMLInputElement) => {
    const parsed = Number.parseInt(input.value.replace(/\D/g, ""), 10);
    if (!Number.isNaN(parsed)) onCommit(parsed);
    // a clamped or unchanged value doesn't come back through props, so the field shows what was applied
    input.value = String(value);
  }}
  <InputGroup.Root class="pointer-coarse:h-11">
    <InputGroup.Addon>{m.products_filters_currency()}</InputGroup.Addon>
    <InputGroup.Input
      aria-label={label}
      inputmode="numeric"
      enterkeyhint="done"
      autocomplete="off"
      {value}
      onblur={(event) => commit(event.currentTarget)}
      onkeydown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit(event.currentTarget);
        }
      }}
      class="tabular-nums"
    />
  </InputGroup.Root>
{/snippet}

<div class="flex flex-col gap-5">
  <Slider
    type="multiple"
    min={lo}
    max={hi}
    step={PRICE_STEP}
    bind:value={sliderValue}
    aria-label={m.products_filters_priceRange()}
    onValueChange={slide}
  />

  <div class="flex items-center gap-3">
    {@render priceInput(m.products_filters_minPrice(), min, (value) =>
      setPrice(Math.min(clamp(value), max), max),
    )}
    <span aria-hidden="true" class="text-muted-foreground">–</span>
    {@render priceInput(m.products_filters_maxPrice(), max, (value) =>
      setPrice(min, Math.max(clamp(value), min)),
    )}
  </div>
</div>
