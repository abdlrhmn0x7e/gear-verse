<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    class: className,
    children,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div
  class={cn("mx-auto w-full max-w-7xl px-6 lg:px-8", className)}
  {...restProps}
>
  {@render children?.()}
</div>
