<script lang="ts">
  import CheckCheckIcon from "~icons/lucide/check-check";
  import CheckIcon from "~icons/lucide/check";
  import ToggleRightIcon from "~icons/lucide/toggle-right";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import type { AttributeType } from "#lib/schemas/entities/attribute.ts";

  let { type }: { type: AttributeType } = $props();
</script>

{#if type === "SELECT"}
  <Badge variant="success"><CheckIcon /> Select</Badge>
{:else if type === "MULTISELECT"}
  <Badge variant="secondary"><CheckCheckIcon /> Multi Select</Badge>
{:else if type === "BOOLEAN"}
  <Badge variant="default"><ToggleRightIcon /> Boolean</Badge>
{/if}
