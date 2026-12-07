<script lang="ts" module>
  import { tv, type VariantProps } from "tailwind-variants/lite";

  export const ratingVariants = tv({
    base: "transition-colors",
    variants: {
      variant: {
        default: "text-foreground fill-current",
        destructive: "text-destructive fill-current",
        outline: "text-muted-foreground fill-transparent stroke-current",
        secondary: "text-secondary-foreground fill-current",
        yellow: "fill-current text-amber-600 dark:text-amber-400",
      },
    },
    defaultVariants: { variant: "default" },
  });

  export type RatingVariant = VariantProps<typeof ratingVariants>["variant"];
</script>

<script lang="ts">
  import StarIcon from "~icons/lucide/star";
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { Component } from "svelte";
  import type { HTMLAttributes, SVGAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    value = $bindable(0),
    name,
    max = 5,
    size = 20,
    icon: Icon = StarIcon,
    variant = "default",
    readOnly = false,
    disabled = false,
    precision = 1,
    onValueChange,
    onValueHover,
    class: className,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    value?: number;
    name?: string;
    max?: number;
    size?: number;
    icon?: Component<SVGAttributes<SVGSVGElement>>;
    variant?: RatingVariant;
    readOnly?: boolean;
    disabled?: boolean;
    /** The step a press or an arrow key moves by, from 0 (exclusive) to 1 */
    precision?: number;
    onValueChange?: (value: number) => void;
    onValueHover?: (value: number) => void;
  } = $props();

  const id = $props.id();
  const ratingName = $derived(name ?? `rating-${id}`);
  const interactive = $derived(!readOnly && !disabled);
  let hovered = $state(0);

  const stars = $derived(
    Array.from({ length: max }, (_, index) =>
      Array.from(
        { length: Math.floor(1 / precision) },
        (_, i) => index + precision * (i + 1),
      ),
    ),
  );

  function set(next: number) {
    value = next;
    onValueChange?.(next);
  }

  function hover(next: number) {
    hovered = next;
    onValueHover?.(next);
  }

  // the point under the pointer, rounded up to the precision; the star's width runs the other way in RTL
  function pointAt(event: MouseEvent, point: number) {
    const el = event.currentTarget as HTMLElement;
    const { left, width } = el.getBoundingClientRect();
    if (width === 0) return 0;
    const ratio = (event.clientX - left) / width;
    const fill = getComputedStyle(el).direction === "rtl" ? 1 - ratio : ratio;
    return Math.ceil(point) - 1 + Math.ceil(fill / precision) * precision;
  }

  function onkeydown(event: KeyboardEvent) {
    if (!interactive) return;
    const keys: Record<string, () => number> = {
      ArrowRight: () => (value + precision > max ? 0 : value + precision),
      ArrowUp: () => (value + precision > max ? 0 : value + precision),
      ArrowLeft: () => (value - precision < 0 ? max : value - precision),
      ArrowDown: () => (value - precision < 0 ? max : value - precision),
      " ": () => (value === 0 ? precision : 0),
      Enter: () => (value === 0 ? precision : 0),
      Home: () => precision,
      End: () => max,
    };
    const next = keys[event.key];
    if (!next) return;
    event.preventDefault();
    set(next());
  }
</script>

<!-- focusable only as a radiogroup, when it is interactive -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  bind:this={ref}
  data-slot="rating"
  role={readOnly ? "img" : "radiogroup"}
  tabindex={interactive ? 0 : undefined}
  data-disabled={disabled}
  data-readonly={readOnly}
  class={cn(
    "flex gap-px focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:outline-none",
    disabled && "opacity-50",
    className,
  )}
  aria-label={readOnly ? `${value} stars` : "Rating"}
  aria-valuemin={0}
  aria-valuemax={max}
  aria-valuenow={value}
  aria-valuetext={`${value} of ${max} stars`}
  onkeydown={readOnly ? undefined : onkeydown}
  onmousedown={readOnly ? undefined : (event) => event.preventDefault()}
  {...restProps}
>
  {#each stars as points, index (index)}
    <span
      data-slot="rating-star"
      class={cn(
        "relative",
        interactive && "transition-transform hover:scale-110",
        disabled && "cursor-not-allowed",
      )}
      aria-disabled={disabled}
      aria-hidden={readOnly}
    >
      {#each points as point (point)}
        {@const partial = point % 1}
        {@const filled = (hovered || value) >= point}
        <svelte:element
          this={readOnly ? "span" : "label"}
          data-slot="rating-item"
          for={readOnly ? undefined : `${ratingName}-${point}`}
          aria-label={`${point} Stars`}
          data-disabled={disabled}
          data-readonly={readOnly}
          data-filled={filled}
          role="presentation"
          class={cn(
            "[&_svg]:pointer-events-none",
            partial &&
              "pointer-events-none absolute start-0 top-0 overflow-hidden",
            interactive && "cursor-pointer hover:scale-105",
            disabled && "cursor-not-allowed opacity-50",
          )}
          style:width={partial && filled ? `${partial * 100}%` : undefined}
          onclick={readOnly
            ? undefined
            : (event: MouseEvent) => {
                if (!interactive) return;
                const next = pointAt(event, point);
                hover(0);
                set(next === value ? 0 : next);
                (event.currentTarget as HTMLElement).blur();
              }}
          onmousemove={readOnly
            ? undefined
            : (event: MouseEvent) =>
                interactive && hover(pointAt(event, point))}
          onmouseleave={readOnly ? undefined : () => (hovered = 0)}
        >
          {#if filled}
            <Icon
              width={size}
              height={size}
              class={ratingVariants({ variant })}
            />
          {:else if !partial}
            <Icon
              width={size}
              height={size}
              class={cn(
                "fill-muted-foreground/20 stroke-muted-foreground/10",
                variant === "yellow" &&
                  "fill-amber-600/30 stroke-amber-600/10 dark:fill-amber-400/30 dark:stroke-amber-400/10",
              )}
            />
          {/if}
        </svelte:element>
        {#if !readOnly}
          <input
            type="radio"
            id={`${ratingName}-${point}`}
            name={ratingName}
            value={point}
            class="sr-only"
            tabindex={-1}
            data-slot="rating-input"
          />
        {/if}
      {/each}
    </span>
  {/each}
</div>
