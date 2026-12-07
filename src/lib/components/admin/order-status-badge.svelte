<script lang="ts">
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { orderStatusMap, type OrderStatusValue } from "./order-status.ts";

  let {
    status,
    variant = "badge",
  }: { status: OrderStatusValue; variant?: "badge" | "plain" } = $props();

  const entry = $derived(orderStatusMap[status] ?? orderStatusMap.CANCELLED);
</script>

{#if variant === "plain"}
  <div class="flex items-center gap-1">
    <entry.icon />
    <span>{entry.label}</span>
  </div>
{:else}
  <Badge variant={entry.variant}>
    <entry.icon />
    {entry.label}
  </Badge>
{/if}
