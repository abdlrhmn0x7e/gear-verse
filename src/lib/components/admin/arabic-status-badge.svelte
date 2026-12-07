<script lang="ts">
  import CheckIcon from "~icons/lucide/check";
  import type { ArabicStatus } from "#lib/arabic.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { arabicStatusBadges } from "./arabic-status.ts";

  /** The Arabic copy's status; the text carries it, the colour only backs it up. */
  let { status, class: className }: { status: ArabicStatus; class?: string } =
    $props();

  const badge = $derived(arabicStatusBadges[status]);
</script>

<Badge variant={badge.variant} class={className}>
  {#if status === "reviewed"}<CheckIcon data-icon="inline-start" />{/if}
  <span class="sr-only">Arabic </span>
  {badge.label}
</Badge>
