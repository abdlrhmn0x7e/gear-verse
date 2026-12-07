<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import RotateCwIcon from "~icons/lucide/rotate-cw";
  import ErrorHead from "#lib/components/error-head.svelte";
  import NotFoundContent from "#lib/components/not-found-content.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
</script>

<!-- inside the storefront layout, so the navbar and footer stay and the shopper can retry or move on -->
<ErrorHead />

{#if page.status === 404}
  <NotFoundContent />
{:else}
  <div
    class="flex min-h-svh flex-col items-center justify-center gap-4 px-6 pb-12 text-center"
  >
    <h1 class="text-headline-sm text-balance md:text-headline">
      {m.errors_error_title()}
    </h1>
    <p class="max-w-md text-body-lg text-pretty text-muted-foreground">
      {m.errors_error_description()}
    </p>
    <div class="mt-2 flex flex-wrap items-center justify-center gap-3">
      <Button size="lg" onclick={() => refreshAll()}>
        <RotateCwIcon data-icon="inline-start" />
        {m.errors_error_retry()}
      </Button>
      <Button size="lg" variant="outline" href={localizeHref("/products")}>
        {m.errors_error_browse()}
        <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
      </Button>
    </div>
  </div>
{/if}
