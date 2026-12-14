<script lang="ts">
  import CreditCardIcon from "~icons/lucide/credit-card";
  import HandCoinsIcon from "~icons/lucide/hand-coins";
  import { Badge } from "#lib/components/ui/badge/index.ts";

  let {
    method,
    variant = "badge",
  }: { method: "COD" | "ONLINE"; variant?: "badge" | "plain" } = $props();

  const methods = {
    COD: { icon: HandCoinsIcon, label: "Cash on delivery" },
    ONLINE: { icon: CreditCardIcon, label: "InstaPay or mobile wallet" },
  };
  const entry = $derived(methods[method]);
</script>

{#if variant === "plain"}
  <div class="flex items-center gap-1">
    <entry.icon />
    <span>{entry.label}</span>
  </div>
{:else}
  <Badge variant="secondary">
    <entry.icon />
    {entry.label}
  </Badge>
{/if}
