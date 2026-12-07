<script lang="ts">
  import PackageCheckIcon from "~icons/lucide/package-check";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { Dashboard } from "./kpi-cards.svelte";
  import Panel from "./panel.svelte";
  import PanelEmpty from "./panel-empty.svelte";

  /** The emptiest stock rows on sale, each a link to its row in the inventory. */
  let { lowStock }: { lowStock: Dashboard["lowStock"] } = $props();
</script>

<Panel
  title="Low stock"
  link={{ href: "/admin/inventory", label: "Inventory" }}
>
  {#if lowStock.items.length === 0}
    <PanelEmpty icon={PackageCheckIcon}>
      Everything on sale has more than {lowStock.threshold} left.
    </PanelEmpty>
  {:else}
    <ul class="-mx-2 flex flex-col">
      {#each lowStock.items as item (item.id)}
        {@const variant = item.values.join(" / ")}
        <li>
          <a
            href="/admin/inventory?inventorySearch={encodeURIComponent(
              item.title,
            )}"
            class="flex items-center gap-3 rounded-lg px-2 py-2 text-sm outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate">{item.title}</span>
              {#if variant}
                <span class="block truncate text-xs text-muted-foreground">
                  {variant}
                </span>
              {/if}
            </span>
            <!-- an empty row takes the outline badge in red; the tinted one would be too faint for red text -->
            <Badge
              variant={item.quantity === 0 ? "outline" : "warning"}
              class={cn(
                "rounded-full tabular-nums",
                item.quantity === 0 && "text-destructive",
              )}
            >
              {item.quantity} left
            </Badge>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</Panel>
