<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";
  import type { TrustPromise } from "./trust-promises.ts";

  /** A promise with its icon on a raised tile, for the soft grey panels on the home and product pages. The tile radius nests inside the panel's rounded-3xl and p-4. */
  let { promise, class: className }: { promise: TrustPromise; class?: string } =
    $props();
</script>

<li class={cn("flex items-center gap-4", className)}>
  <span
    class="flex size-12 shrink-0 items-center justify-center rounded-lg bg-raised"
  >
    <promise.icon class="size-5" stroke-width="1.5" />
  </span>
  <div class="min-w-0 space-y-0.5">
    <p class="font-medium">{promise.panelTitle()}</p>
    <p class="text-sm text-pretty text-muted-foreground">
      {promise.description()}
    </p>
  </div>
</li>
