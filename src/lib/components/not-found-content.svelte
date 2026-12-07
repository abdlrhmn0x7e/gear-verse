<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
</script>

<div
  class="flex min-h-svh flex-col items-center justify-center gap-4 px-6 pb-12 text-center"
>
  <p class="text-sm font-medium text-muted-foreground tabular-nums">404</p>
  <h1 class="text-headline-sm text-balance md:text-headline">
    {m.errors_notFound_title()}
  </h1>
  <p class="max-w-md text-body-lg text-pretty text-muted-foreground">
    {m.errors_notFound_description()}
  </p>
  <Button size="lg" class="mt-2" href={localizeHref("/products")}>
    {m.errors_notFound_browse()}
    <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
  </Button>
</div>
