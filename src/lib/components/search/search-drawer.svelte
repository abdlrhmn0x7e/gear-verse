<script lang="ts">
  import { goto } from "$app/navigation";
  import SearchIcon from "~icons/lucide/search";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import { Separator } from "#lib/components/ui/separator/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import SearchResults from "./search-results.svelte";
  import { searchProducts } from "./search-query.svelte.ts";

  let { open = $bindable(false) }: { open?: boolean } = $props();

  let search = $state("");
  let input = $state<HTMLInputElement | null>(null);
  // mounted with the page from then on, so it searches only while open
  const results = searchProducts(
    () => search,
    () => open,
  );
</script>

<Drawer.Root bind:open>
  <!-- a fixed height rather than a min-height: the drawer caps itself above the keyboard when it opens, and a
       min-height would win and push its top off screen. The drawer exists to type into, so its field takes focus. -->
  <Drawer.Content class="h-[75svh]" initialFocus={() => input ?? undefined}>
    <Drawer.Header>
      <Drawer.Title>{m.products_search_title()}</Drawer.Title>
    </Drawer.Header>
    <div class="space-y-4 px-4 pb-4">
      <InputGroup.Root class="pointer-coarse:h-11">
        <InputGroup.Input
          bind:ref={input}
          bind:value={search}
          type="search"
          enterkeyhint="search"
          aria-label={m.products_search_title()}
          placeholder={m.products_search_drawerPlaceholder()}
          class="[&::-webkit-search-cancel-button]:appearance-none"
          onkeydown={(event) => {
            // the keyboard's Search key shows everything that matches, as Enter does in the desktop dialog
            const query = search.trim();
            if (event.key !== "Enter" || !query) return;
            event.preventDefault();
            // the page it lands on replaces the drawer's history entry, so back returns here with it closed
            void goto(
              localizeHref(`/products?title=${encodeURIComponent(query)}`),
              {
                replace: true,
              },
            );
          }}
        />
        <InputGroup.Addon><SearchIcon /></InputGroup.Addon>
      </InputGroup.Root>

      <Separator />
    </div>

    <!-- the field stays put while the results scroll under it -->
    <Drawer.Body>
      <SearchResults
        products={results.query.data?.data}
        pending={results.query.isPending}
        error={results.query.isError}
        title={results.title}
        onNavigate={() => {}}
      />
    </Drawer.Body>
  </Drawer.Content>
</Drawer.Root>
