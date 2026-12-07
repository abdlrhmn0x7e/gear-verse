<script lang="ts">
  import Spinner from "#lib/components/admin/spinner.svelte";
  import * as Command from "#lib/components/ui/command/index.ts";
  import type { Attachment } from "svelte/attachments";
  import type { FilterField, FilterOption } from "./types.ts";

  /** A field's options as a searchable list with a check on each picked one. */
  let {
    field,
    selected,
    onToggle,
    onLoad,
  }: {
    field: FilterField;
    selected: string[];
    onToggle: (value: string) => void;
    /** Each page `loadOptions` returns, so the chip can name the values. */
    onLoad?: (options: FilterOption[]) => void;
  } = $props();

  let search = $state("");
  let loaded = $state<FilterOption[]>([]);
  let cursor = $state<string>();
  let loading = $state(false);
  let failed = $state(false);
  let request = 0;

  const options = $derived(field.loadOptions ? loaded : (field.options ?? []));

  async function load(query: string, after?: string) {
    const id = ++request;
    loading = true;
    failed = false;
    try {
      const page = await field.loadOptions!(query, { cursor: after });
      if (id !== request) return;
      loaded = after ? [...loaded, ...page.items] : page.items;
      cursor = page.nextCursor;
      onLoad?.(page.items);
    } catch {
      if (id === request) failed = true;
    } finally {
      if (id === request) loading = false;
    }
  }

  // a new search starts from the first page
  $effect(() => {
    if (!field.loadOptions) return;
    const query = search;
    const timer = setTimeout(() => load(query), query ? 200 : 0);
    return () => clearTimeout(timer);
  });

  // mounted after each page, so a page the search filtered down to nothing loads the next one at once
  const loadMore: Attachment<HTMLElement> = (node) => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) load(search, cursor);
    });
    observer.observe(node);
    return () => observer.disconnect();
  };
</script>

<Command.Root shouldFilter={!field.loadOptions}>
  <Command.Input
    placeholder={field.placeholder ?? "Search..."}
    bind:value={search}
  />
  <Command.List class="p-1.5">
    {#if loading && options.length === 0}
      <div class="flex justify-center py-6 text-muted-foreground">
        <Spinner />
      </div>
    {:else if failed && options.length === 0}
      <p class="py-6 text-center text-sm text-muted-foreground">
        Couldn't load the options.
      </p>
    {:else}
      <Command.Empty>No results.</Command.Empty>
    {/if}
    {#each options as option (option.value)}
      <Command.Item
        value={option.value}
        keywords={[option.label, ...(option.keywords ?? [])]}
        data-checked={selected.includes(option.value)}
        onSelect={() => onToggle(option.value)}
      >
        {#if option.icon}<option.icon />{/if}
        <span class="flex min-w-0 flex-col">
          <span class="truncate">{option.label}</span>
          {#if option.description}
            <span class="truncate text-xs font-normal text-muted-foreground">
              {option.description}
            </span>
          {/if}
        </span>
      </Command.Item>
    {/each}
    {#if cursor && !loading}
      <div {@attach loadMore} class="h-px"></div>
    {:else if loading && options.length > 0}
      <div class="flex justify-center py-2 text-muted-foreground">
        <Spinner />
      </div>
    {/if}
  </Command.List>
</Command.Root>
