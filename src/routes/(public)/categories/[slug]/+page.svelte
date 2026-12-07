<script lang="ts">
  import Seo from "#lib/components/seo.svelte";
  import CategoryPage from "./category-page.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<Seo meta={data.meta} jsonLd={data.jsonLd} />

<!-- each category has its own attribute params, so following a chip starts over -->
{#key data.slug}
  <CategoryPage {data} />
{/key}
