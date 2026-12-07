<script lang="ts">
  import { page } from "$app/state";
  import ErrorHead from "#lib/components/error-head.svelte";

  let { children } = $props();
</script>

<!-- checkout and orders are per customer, so they stay out of search results; they keep the site's own title, as
     Next.js rendered them. An error page adds its own head, so only the robots tag stays for it. -->
<svelte:head>
  {#if page.error}
    <meta name="robots" content="noindex, nofollow" />
  {/if}
</svelte:head>
{#if !page.error}
  <ErrorHead robots="noindex, nofollow" />
{/if}

{@render children()}
