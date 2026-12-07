<script lang="ts">
  import { page } from "$app/state";
  import HouseIcon from "~icons/lucide/house";
  import SkullIcon from "~icons/lucide/skull";
  import ErrorHead from "#lib/components/error-head.svelte";
  import NotFoundContent from "#lib/components/not-found-content.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
</script>

<!-- errors outside the storefront layout: the admin's 404 for non-admins, or a root layout that failed to load -->
<ErrorHead />

{#if page.status === 404}
  <NotFoundContent />
{:else}
  <div class="flex min-h-svh flex-col items-center justify-center gap-3 pb-12">
    <SkullIcon class="size-24" />
    <h1 class="text-title text-balance">{m.errors_global_title()}</h1>
    <p class="text-muted-foreground">{m.errors_global_description()}</p>
    <Button size="lg" href={localizeHref("/")}>
      <HouseIcon />
      {m.errors_global_home()}
    </Button>
  </div>
{/if}
