<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  /** Ends a short product row with a way to the full store, so the row never looks unfinished. */
  let { class: className }: { class?: string } = $props();
</script>

<a
  href={localizeHref("/products")}
  class={cn(
    "group flex aspect-square flex-col justify-between gap-8 rounded-3xl bg-card p-6 transition-[background-color] duration-150 outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus md:p-8",
    className,
  )}
>
  <p class="max-w-xs text-title text-balance">{m.products_storeTile_pitch()}</p>
  <span class="inline-flex items-center gap-2 text-sm font-medium">
    {m.products_storeTile_cta()}
    <ArrowRightIcon
      class="size-4 transition-[translate] duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
    />
  </span>
</a>
