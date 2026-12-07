<script lang="ts">
  import { goto } from "$app/navigation";
  import { Dialog } from "bits-ui";
  import LoaderIcon from "~icons/lucide/loader";
  import SearchIcon from "~icons/lucide/search";
  import { Kbd, KbdGroup } from "#lib/components/ui/kbd/index.ts";
  import { Separator } from "#lib/components/ui/separator/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import SearchResults from "./search-results.svelte";
  import { searchProducts } from "./search-query.svelte.ts";

  let {
    open = $bindable(false),
    anchor,
    trigger,
  }: {
    open?: boolean;
    /** the box around the navbar's search pill; the dialog grows out of it */
    anchor: HTMLElement;
    /** the pill, which keeps the dialog open when pressed and gets focus back when it closes */
    trigger: HTMLElement | undefined;
  } = $props();

  let search = $state("");
  let highlighted = $state<number | null>(null);
  const results = searchProducts(() => search);
  const products = $derived(results.query.data?.data);

  // a pill narrower than 300px opens a 500px dialog; a wider one doubles
  const width = $derived(
    anchor.clientWidth < 300 ? 500 : anchor.clientWidth * 2,
  );

  function close() {
    open = false;
  }

  function onkeydown(event: KeyboardEvent) {
    const count = products?.length ?? 0;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (count === 0) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      highlighted =
        ((highlighted ?? (step > 0 ? -1 : count)) + step + count) % count;
    } else if (event.key === "Enter") {
      event.preventDefault();
      const product =
        highlighted === null ? undefined : products?.[highlighted];
      // nothing highlighted: Enter means "show me everything that matches"
      const query = search.trim();
      const href = product
        ? `/products/${product.slug}`
        : query
          ? `/products?title=${encodeURIComponent(query)}`
          : undefined;
      if (!href) return;
      close();
      void goto(localizeHref(href));
    }
  }
</script>

<Dialog.Root bind:open>
  <!-- rendered in place, beside the pill, so the bar turns into the popover surface around it -->
  <div
    class="pointer-events-none absolute -inset-x-5 inset-y-0 has-data-[state=open]:pointer-events-auto"
  >
    <Dialog.Content
      onInteractOutside={(event) => {
        if (trigger?.contains(event.target as Node)) event.preventDefault();
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        trigger?.focus();
      }}
      class="group relative z-50 flex w-fit flex-col gap-4 duration-100 focus-visible:outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
    >
      <Dialog.Title class="sr-only">{m.products_search_title()}</Dialog.Title>

      <div class="h-[350px] rounded-lg" style:width="{width}px">
        <div class="relative z-10 flex h-full flex-col gap-2 ps-2">
          <div class="relative z-10 flex w-full items-center gap-4 px-4 py-2">
            <SearchIcon
              class="size-[17px] transition-transform group-data-[state=closed]:animate-search-icon-out group-data-[state=open]:animate-search-icon-in"
            />
            <!-- svelte-ignore a11y_autofocus -->
            <input
              type="search"
              enterkeyhint="search"
              autofocus
              aria-label={m.products_search_title()}
              placeholder={m.products_search_title()}
              bind:value={search}
              {onkeydown}
              class="w-full transition-all duration-200 group-data-[state=closed]:-translate-x-4 group-data-[state=open]:translate-x-0 focus-visible:outline-none rtl:group-data-[state=closed]:translate-x-4 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {#if results.query.isFetching}
              <LoaderIcon class="size-6 animate-spin" />
            {:else}
              <KbdGroup
                class="absolute end-3 top-1/2 z-10 -translate-y-1/2 pt-1"
              >
                <Kbd>Esc</Kbd>
              </KbdGroup>
            {/if}
          </div>

          <Separator />

          <SearchResults
            {products}
            pending={results.query.isPending}
            error={results.query.isError}
            title={results.title}
            {highlighted}
            onHighlight={(index) => (highlighted = index)}
            onNavigate={close}
            class="scroll-fade overflow-y-auto"
          />
        </div>

        <div
          class="surface-control absolute -inset-y-2 start-0 -end-2 origin-top-left rounded-[24px] surface-floating [--surface-shadow:var(--shadow-xl)] group-data-[state=closed]:animate-search-dialog-out group-data-[state=open]:animate-search-dialog-in rtl:origin-top-right"
        ></div>
      </div>
    </Dialog.Content>
  </div>
</Dialog.Root>
