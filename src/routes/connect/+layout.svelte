<script lang="ts">
  let { children } = $props();
</script>

<!-- connecting ChatGPT or Claude to the store is for admins, never for search -->
<svelte:head>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

{@render children()}
