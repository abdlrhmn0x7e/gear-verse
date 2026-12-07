<script lang="ts" module>
  /** Hides the browser's own spin buttons and leaves room for the stepper. */
  export const numberInputClassName =
    "pe-9 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
</script>

<script lang="ts">
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import ArrowUp01Icon from "~icons/hugeicons/arrow-up-01";

  let {
    onIncrement,
    onDecrement,
  }: { onIncrement: () => void; onDecrement: () => void } = $props();

  const button =
    "flex h-full w-5 cursor-pointer items-center justify-center bg-muted text-muted-foreground transition-colors outline-none hover:bg-accent [&_svg]:size-2.5";
</script>

<!-- pointer-only: the arrow keys already step a number input -->
<div
  class="absolute end-3 top-1.5 bottom-1.5 flex flex-col gap-0.5 overflow-hidden rounded-lg opacity-0 transition-opacity group-hover:opacity-100"
>
  <button
    type="button"
    tabindex={-1}
    aria-label="Increase"
    class={button}
    onclick={(event) => {
      event.stopPropagation();
      onIncrement();
    }}
  >
    <ArrowUp01Icon stroke-width="2" />
  </button>
  <button
    type="button"
    tabindex={-1}
    aria-label="Decrease"
    class={button}
    onclick={(event) => {
      event.stopPropagation();
      onDecrement();
    }}
  >
    <ArrowDown01Icon stroke-width="2" />
  </button>
</div>
