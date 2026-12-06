<script lang="ts">
  let { data }: { data: Record<string, unknown> } = $props();

  // `<` is escaped so no value can close the script tag
  const json = $derived(JSON.stringify(data).replace(/</g, "\\u003c"));
</script>

<!-- Svelte can't interpolate inside <script>, so the tag is written whole; `json` is escaped above -->
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
{@html `<script type="application/ld+json">${json}</script>`}
