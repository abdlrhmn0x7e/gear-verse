<script lang="ts">
  import ArrowRightIcon from "~icons/tabler/arrow-right";
  import FolderIcon from "~icons/tabler/folder";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import { getLocale, localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { MenuCategory } from "./menu-categories.ts";

  let { categories }: { categories: MenuCategory[] } = $props();

  const locale = getLocale();
</script>

<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
  {#each categories as category (category.slug)}
    {@const Icon = iconsMap.get(category.icon) ?? FolderIcon}
    <a
      href={localizeHref(`/categories/${category.slug}`)}
      class="group flex flex-col gap-6 rounded-2xl bg-tile p-4 transition-[background-color] duration-150 outline-none hover:bg-tile-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <Icon class="size-5" stroke-width="1.75" />
      <!-- isolated, so a name still in English keeps its punctuation in place in Arabic -->
      <span class="text-sm font-medium">
        <bdi {...localizedCopyProps(locale, category.fallback.name)}>
          {category.name}
        </bdi>
      </span>
    </a>
  {/each}

  <a
    href={localizeHref("/products")}
    class="flex flex-col justify-between gap-6 rounded-2xl border p-4 transition-[background-color] duration-150 outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
  >
    <ArrowRightIcon class="size-5 rtl:-scale-x-100" stroke-width="1.75" />
    <span class="text-sm font-medium">{m.nav_shopEverything()}</span>
  </a>
</div>
