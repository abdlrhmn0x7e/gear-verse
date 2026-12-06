<script lang="ts">
  import type { ComponentProps } from "svelte";
  import ArrowRight01Icon from "~icons/hugeicons/arrow-right-01";
  import { cn } from "#lib/utils/cn.ts";
  import PaginationLink from "./pagination-link.svelte";

  let {
    class: className,
    text = "Next",
    ...restProps
  }: ComponentProps<typeof PaginationLink> & { text?: string } = $props();
</script>

<PaginationLink
  aria-label="Go to next page"
  size="default"
  class={cn("pe-2!", className)}
  {...restProps}
>
  <span class="hidden sm:block">{text}</span>
  <ArrowRight01Icon
    stroke-width="2"
    data-icon="inline-end"
    class="rtl:-scale-x-100"
  />
</PaginationLink>
