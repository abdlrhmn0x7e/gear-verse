<script lang="ts">
  import type { ArabicStatus } from "#lib/arabic.ts";
  import { badgeVariants } from "#lib/components/ui/badge/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { arabicStatusBadges, arabicStatusLabels } from "./arabic-status.ts";

  /** The status as a one-letter chip, for rows too narrow for the badge; the tooltip spells it out. */
  let { status }: { status: ArabicStatus } = $props();
</script>

<Tooltip.Root>
  <Tooltip.Trigger
    class={cn(
      badgeVariants({ variant: arabicStatusBadges[status].variant }),
      "size-4 rounded-md p-0 leading-none",
    )}
  >
    <span aria-hidden="true" lang="ar">ع</span>
    <span class="sr-only">{arabicStatusLabels[status]}</span>
  </Tooltip.Trigger>
  <Tooltip.Content>{arabicStatusLabels[status]}</Tooltip.Content>
</Tooltip.Root>
