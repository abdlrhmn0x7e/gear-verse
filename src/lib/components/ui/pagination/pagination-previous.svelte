<script lang="ts">
  import type { ComponentProps } from "svelte";
  import ArrowLeft01Icon from "~icons/hugeicons/arrow-left-01";
  import { cn } from "#lib/utils/cn.js";
  import PaginationLink from "./pagination-link.svelte";

  let {
    class: className,
    text = "Previous",
    ...restProps
  }: ComponentProps<typeof PaginationLink> & { text?: string } = $props();
</script>

<PaginationLink
  aria-label="Go to previous page"
  size="default"
  class={cn("ps-2!", className)}
  {...restProps}
>
  <ArrowLeft01Icon
    stroke-width="2"
    data-icon="inline-start"
    class="rtl:-scale-x-100"
  />
  <span class="hidden sm:block">{text}</span>
</PaginationLink>
