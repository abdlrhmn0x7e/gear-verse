<script lang="ts">
  import MinusIcon from "~icons/lucide/minus";
  import PlusIcon from "~icons/lucide/plus";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  let {
    quantity,
    itemLabel,
    onDecrement,
    onIncrement,
    canIncrement,
    pending = false,
    class: className,
  }: {
    quantity: number;
    /** names the item in the button labels, e.g. "Decrease quantity of Akko TAC75" */
    itemLabel: string;
    onDecrement: () => void;
    onIncrement: () => void;
    canIncrement: boolean;
    pending?: boolean;
    class?: string;
  } = $props();
</script>

<div
  role="group"
  aria-label={m.cart_quantity_group({ item: itemLabel })}
  class={cn(
    "surface-control inline-flex h-9 items-center rounded-full p-0.5",
    className,
  )}
>
  <Button
    variant="ghost"
    size="icon-sm"
    onclick={onDecrement}
    disabled={pending}
    aria-label={quantity === 1
      ? m.cart_quantity_remove({ item: itemLabel })
      : m.cart_quantity_decrease({ item: itemLabel })}
  >
    <MinusIcon />
  </Button>
  <output
    aria-live="polite"
    class="min-w-8 text-center text-sm font-medium tabular-nums"
  >
    {quantity}
  </output>
  <Button
    variant="ghost"
    size="icon-sm"
    onclick={onIncrement}
    disabled={pending || !canIncrement}
    aria-label={m.cart_quantity_increase({ item: itemLabel })}
  >
    <PlusIcon />
  </Button>
</div>
