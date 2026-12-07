<script lang="ts">
  import {
    createInfiniteQuery,
    keepPreviousData,
  } from "@tanstack/svelte-query";
  import EyeIcon from "~icons/lucide/eye";
  import ImageOffIcon from "~icons/lucide/image-off";
  import LoaderCircleIcon from "~icons/lucide/loader-circle";
  import StoreImage from "#lib/components/store-image.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Checkbox } from "#lib/components/ui/checkbox/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc, type RouterOutput } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { getMediaStore } from "./media-store.svelte.ts";

  type Media =
    RouterOutput["admin"]["media"]["queries"]["getPage"]["data"][number];

  let { search, view }: { search: string; view: "list" | "grid" } = $props();

  const store = getMediaStore();

  const input = $derived({ pageSize: 10, filters: { name: search } });
  const query = createInfiniteQuery(() => ({
    queryKey: ["admin", "media", "queries", "getPage", input],
    queryFn: ({ pageParam }) =>
      trpc.admin.media.queries.getPage.query({ ...input, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  }));
  const media = $derived(query.data?.pages.flatMap((page) => page.data));

  // a row click hears only the row, so the shift key is read on the way down
  let lastClicked = $state<number | null>(null);

  function pick(item: Media, picked = !store.has(item.id)) {
    if (!store.toggle({ mediaId: item.id, url: item.url }, picked)) {
      toast.error(`You can only select up to ${store.maxFiles} media`);
    }
  }

  function pickRow(item: Media, shiftKey: boolean) {
    const items = media ?? [];
    if (shiftKey && lastClicked !== null && store.maxFiles !== 1) {
      const from = items.findIndex((m) => m.id === lastClicked);
      const to = items.findIndex((m) => m.id === item.id);
      const [start, end] = from < to ? [from, to] : [to, from];
      for (const m of items.slice(start, end + 1)) {
        if (!store.has(m.id)) pick(m, true);
      }
    } else {
      pick(item);
    }
    lastClicked = item.id;
  }

  function togglePreview(url: string) {
    store.previewUrl = store.previewUrl === url ? null : url;
  }

  /** Loads the next page when the end of the list scrolls into view. */
  function loadMore(el: HTMLElement) {
    // re-observe after each page, in case the sentinel is still in view
    void media?.length;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && query.hasNextPage && !query.isFetching) {
        void query.fetchNextPage();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }

  const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
</script>

{#if query.isPending}
  <div class="flex h-full items-center justify-center">
    <LoaderCircleIcon class="size-6 animate-spin text-muted-foreground" />
  </div>
{:else if query.isError || !media || media.length === 0}
  <div class="flex h-full flex-col items-center justify-center gap-2">
    <ImageOffIcon class="size-16 text-muted-foreground" />
    <p class="text-muted-foreground select-none">
      {query.isError ? "Error loading media." : "No media found."}
    </p>
  </div>
{:else}
  <div
    class={cn(
      "h-full overflow-y-auto transition-opacity",
      query.isFetching && !query.isFetchingNextPage && "opacity-50",
    )}
  >
    {#if view === "grid"}
      <div class="flex flex-wrap gap-3">
        {#each media as item (item.id)}
          {@const checked = store.has(item.id)}
          <!-- the checkbox is the control; a click anywhere on the tile is a shortcut for it -->
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div
            class="group relative flex flex-col items-center gap-2 rounded-lg p-2 hover:bg-input/30"
            onclick={() => pick(item)}
          >
            <Checkbox
              class="absolute top-4 left-4 z-10 bg-background"
              aria-label={`Select ${item.name}`}
              {checked}
              onclick={(event) => event.stopPropagation()}
              onCheckedChange={(value) => pick(item, value)}
            />
            <Button
              size="icon-sm"
              class={cn(
                "absolute right-4 bottom-15 z-10 opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
                store.previewUrl === item.url && "opacity-100",
              )}
              aria-label={`Preview ${item.name}`}
              aria-pressed={store.previewUrl === item.url}
              onclick={(event) => {
                event.stopPropagation();
                togglePreview(item.url);
              }}
            >
              <EyeIcon />
            </Button>
            <div class="size-32 overflow-hidden rounded-lg border bg-white">
              <StoreImage
                src={item.url}
                alt={item.name}
                width={128}
                height={128}
                class="size-full object-cover"
              />
            </div>
            <div class="text-center">
              <p
                class="max-w-32 truncate text-sm text-muted-foreground select-none"
              >
                {item.name}
              </p>
              <p class="text-xs text-muted-foreground select-none">
                {item.mimeType.split("/")[1]}
              </p>
            </div>
          </div>
        {/each}
      </div>
    {:else}
      <ul class="divide-y select-none" aria-label="Media">
        {#each media as item (item.id)}
          {@const checked = store.has(item.id)}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
          <li
            class={cn(
              "flex cursor-default items-center gap-3 px-2 py-2 hover:bg-muted/50",
              checked && "bg-muted/60",
            )}
            onclick={(event) => pickRow(item, event.shiftKey)}
          >
            <Checkbox
              aria-label={`Select ${item.name}`}
              {checked}
              onclick={(event) => {
                event.stopPropagation();
                pickRow(item, event.shiftKey);
              }}
            />
            <div
              class="size-10 shrink-0 overflow-hidden rounded-md border bg-white"
            >
              <StoreImage
                src={item.url}
                alt={item.name}
                width={40}
                height={40}
                class="size-full object-cover"
              />
            </div>
            <span class="min-w-0 flex-1 truncate text-sm">{item.name}</span>
            {#if !store.previewUrl}
              <span class="w-12 text-xs text-muted-foreground">
                {item.mimeType.split("/")[1]}
              </span>
              <span class="hidden w-28 text-xs text-muted-foreground sm:block">
                {dateFormat.format(item.createdAt)}
              </span>
            {/if}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Preview ${item.name}`}
              aria-pressed={store.previewUrl === item.url}
              onclick={(event) => {
                event.stopPropagation();
                togglePreview(item.url);
              }}
            >
              <EyeIcon />
            </Button>
          </li>
        {/each}
      </ul>
    {/if}

    {#if query.hasNextPage}
      <div class="flex items-center justify-center p-4" {@attach loadMore}>
        <LoaderCircleIcon class="size-4 animate-spin text-muted-foreground" />
      </div>
    {/if}
  </div>
{/if}
