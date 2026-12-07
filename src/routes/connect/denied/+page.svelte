<script lang="ts">
  import Logo from "#lib/components/logo.svelte";
  import * as Card from "#lib/components/ui/card/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { SITE_NAME } from "#lib/seo/metadata.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // the site's description under this page's title, as the Next.js app's root metadata gave every page
  const title = `Can't connect | ${SITE_NAME}`;
  const description = m.common_metadata_description();
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <meta name="application-name" content={SITE_NAME} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:site_name" content={SITE_NAME} />
  <meta property="og:locale" content="en_EG" />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
</svelte:head>

<main class="flex flex-1 flex-col items-center justify-center gap-8 p-6">
  <Logo />
  <Card.Root class="w-full max-w-md">
    {#if data.reason === "client"}
      <Card.Header>
        <Card.Title>Can't connect this app</Card.Title>
        <Card.Description>
          This app isn't one Gear Verse trusts. Connect from ChatGPT or Claude.
        </Card.Description>
      </Card.Header>
    {:else}
      <Card.Header>
        <Card.Title>Admins only</Card.Title>
        <Card.Description>
          Only Gear Verse admins can connect ChatGPT or Claude to the store.
        </Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-col gap-2">
        {#if data.email}
          <p>
            You're signed in as <span class="font-medium">{data.email}</span>.
          </p>
        {/if}
        <p class="text-muted-foreground">
          Sign out of the store and connect again with your admin account.
        </p>
      </Card.Content>
    {/if}
  </Card.Root>
</main>
