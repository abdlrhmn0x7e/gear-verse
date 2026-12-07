<script lang="ts" module>
  import { tv } from "tailwind-variants/lite";

  export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

  const headingVariants = tv({
    base: "scroll-m-20 text-balance",
    variants: {
      level: {
        1: "text-headline-sm md:text-headline",
        2: "text-2xl font-medium tracking-tight md:text-3xl",
        3: "text-title",
        4: "text-lg font-medium md:text-xl",
        5: "text-base font-medium md:text-lg",
        6: "text-sm font-medium md:text-base",
      },
    },
  });
</script>

<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";

  let {
    level = 1,
    as,
    class: className,
    children,
  }: {
    level?: HeadingLevel;
    /** the element to render when the outline needs a different level than the look, e.g. a page's h1 styled small */
    as?: HeadingLevel;
    class?: string;
    children: Snippet;
  } = $props();
</script>

<svelte:element
  this={`h${as ?? level}`}
  class={cn(headingVariants({ level }), className)}
>
  {@render children()}
</svelte:element>
