<script lang="ts" module>
  export type Chip = {
    /** unprefixed, e.g. "/categories/iems" */
    href: string;
    name: string;
    active: boolean;
    /**
     * "all" is "All products", "allIn" is "All {name}" for a parent's own chip, and "category" is a category name,
     * isolated and marked as English or pinned right to left on the Arabic site.
     */
    kind: "all" | "allIn" | "category";
    /** the name is the English fallback of a missing Arabic one */
    fallback?: boolean;
  };
</script>

<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import { getLocale, localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  /** Category navigation for the listings: real links, so crawlers follow them. */
  let {
    label,
    chips,
    level,
  }: { label: string; chips: Chip[]; level: "primary" | "secondary" } =
    $props();

  const chipClassName =
    "inline-flex shrink-0 items-center rounded-full font-medium whitespace-nowrap transition-[scale,background-color,color] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:active:scale-[0.96]";

  // sub-categories sit one level down, so they get a smaller, borderless chip and only one black chip shows at a time
  const chipLevels = {
    primary: {
      size: "h-10 pointer-coarse:h-11 px-5 text-sm",
      active: "surface-selected",
      idle: "surface-control",
    },
    secondary: {
      size: "h-8 pointer-coarse:h-10 px-3.5 text-[13px]",
      active: "bg-tile text-foreground",
      idle: "text-muted-foreground hover:bg-tile hover:text-foreground",
    },
  };

  const styles = $derived(chipLevels[level]);
  const locale = getLocale();
</script>

<nav aria-label={label} class="-mx-6 lg:-mx-8">
  <ul
    class="no-scrollbar flex snap-x snap-mandatory scroll-px-6 gap-2 overflow-x-auto px-6 py-1 lg:scroll-px-8 lg:px-8"
  >
    {#each chips as chip (chip.href)}
      <li class="snap-start">
        <a
          href={localizeHref(chip.href)}
          aria-current={chip.active ? "page" : undefined}
          class={cn(
            chipClassName,
            styles.size,
            chip.active ? styles.active : styles.idle,
          )}
        >
          {#if chip.kind === "all"}
            {chip.name}
          {:else if chip.kind === "allIn"}
            <!-- one inline run, or the inline-flex chip trims the space before the name -->
            <span
              ><ParaglideMessage
                message={m.products_chips_allIn}
                inputs={{ name: chip.name }}
              >
                {#snippet bdi({ children })}<bdi>{@render children?.()}</bdi
                  >{/snippet}
              </ParaglideMessage></span
            >
          {:else}
            <bdi {...localizedCopyProps(locale, chip.fallback)}>{chip.name}</bdi>
          {/if}
        </a>
      </li>
    {/each}
  </ul>
</nav>
