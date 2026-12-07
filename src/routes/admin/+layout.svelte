<script lang="ts">
  import { navigating, page } from "$app/state";
  import AdminShell from "#lib/components/admin/admin-shell.svelte";
  import PageSkeleton from "#lib/components/admin/page-skeleton.svelte";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  // the server renders the admin's palette, language and direction into <html>; this covers arriving from the store
  // by a client navigation
  $effect(() => {
    const html = document.documentElement;
    const { lang, dir } = html;
    html.classList.add("admin");
    html.lang = "en";
    html.dir = "ltr";
    return () => {
      html.classList.remove("admin");
      html.lang = lang;
      html.dir = dir;
    };
  });

  // a new page on its way; a query change on the same page keeps its rows
  const loadingPage = $derived(
    !!navigating.to && navigating.to.route.id !== page.route.id,
  );
</script>

<svelte:head>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<AdminShell>
  {#if loadingPage}
    <PageSkeleton />
  {:else}
    {@render children()}
  {/if}
</AdminShell>
