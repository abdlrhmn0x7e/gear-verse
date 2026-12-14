<script lang="ts">
  import type { Snippet } from "svelte";
  import type { PageMetadata } from "#lib/seo/metadata.ts";
  import Seo from "./seo.svelte";

  let {
    title,
    meta,
    children,
  }: {
    title: string;
    meta: PageMetadata;
    children: Snippet;
  } = $props();
</script>

<Seo {meta} />

<div class="mx-auto w-full max-w-7xl px-6 pt-28 pb-12 md:pt-36 lg:px-8">
  <h1 class="max-w-2xl text-headline-sm text-balance md:text-display-sm">
    {title}
  </h1>
  <article class="typeset mt-8 max-w-2xl md:mt-10">
    {@render children()}
  </article>
</div>
