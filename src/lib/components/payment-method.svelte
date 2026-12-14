<script lang="ts">
  import CreditCardIcon from "~icons/lucide/credit-card";
  import HandCoinsIcon from "~icons/lucide/hand-coins";
  import { Badge } from "#lib/components/ui/badge/index.ts";

  let {
    method,
    variant = "badge",
  }: {
    method: "COD" | "ONLINE";
    variant?: "badge" | "plain";
  } = $props();

  const Icon = $derived(method === "COD" ? HandCoinsIcon : CreditCardIcon);
  const label = $derived(
    method === "COD" ? "Cash on delivery" : "InstaPay or mobile wallet",
  );
</script>

{#if variant === "plain"}
  <div class="flex items-center gap-1">
    <Icon />
    <span>{label}</span>
  </div>
{:else}
  <Badge variant="secondary">
    <Icon />
    {label}
  </Badge>
{/if}
