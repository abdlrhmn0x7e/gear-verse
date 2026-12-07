<script lang="ts">
  import StoreImage from "#lib/components/store-image.svelte";
  import type { BrandRow } from "./brands.ts";

  let { brand }: { brand: BrandRow } = $props();
</script>

<div class="flex min-w-0 items-center gap-3">
  {#if brand.logo}
    <StoreImage
      src={brand.logo.url}
      alt=""
      width={32}
      height={32}
      layout="fixed"
      class="size-8 shrink-0 rounded-sm border bg-white object-contain"
    />
  {:else}
    <span class="size-8 shrink-0 rounded-sm border bg-muted"></span>
  {/if}
  <span class="truncate font-medium">{brand.name}</span>
</div>
