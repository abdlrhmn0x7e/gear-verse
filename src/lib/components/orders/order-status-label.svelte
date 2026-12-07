<script lang="ts">
  import { ORDER_STATUS, type OrderStatusValue } from "#lib/orders/status.ts";
  import { cn } from "#lib/utils/cn.ts";

  let {
    status,
    class: className,
  }: { status: OrderStatusValue; class?: string } = $props();
</script>

<span class={cn("inline-flex items-center gap-2 text-sm font-medium", className)}>
  <span
    aria-hidden="true"
    class={cn("size-2 shrink-0 rounded-full", ORDER_STATUS[status].dot)}
  ></span>
  {ORDER_STATUS[status].label()}
</span>
