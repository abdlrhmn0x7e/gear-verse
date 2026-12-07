<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "#lib/utils/cn.ts";

  /** A pill toggle for multi-select filters; pressed chips switch to the neutral selected fill. */
  let {
    pressed,
    onPressedChange,
    class: className,
    children,
  }: {
    pressed: boolean;
    onPressedChange: (pressed: boolean) => void;
    class?: string;
    children: Snippet;
  } = $props();
</script>

<button
  type="button"
  aria-pressed={pressed}
  onclick={() => onPressedChange(!pressed)}
  class={cn(
    "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-[scale,background-color,color,box-shadow] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:active:scale-[0.96] pointer-coarse:h-11",
    pressed ? "surface-selected" : "surface-control",
    className,
  )}
>
  {@render children()}
</button>
