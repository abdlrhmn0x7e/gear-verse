<script lang="ts">
  import { mode, setMode } from "mode-watcher";
  import { onMount, untrack } from "svelte";
  import ImagesIcon from "~icons/lucide/images";
  import MoonIcon from "~icons/lucide/moon";
  import SunIcon from "~icons/lucide/sun";
  import { Editor } from "#lib/components/admin/editor/index.ts";
  import {
    Dropzone,
    FileDropzone,
    MediaDialog,
    MediaStore,
    setMediaStore,
    type FileRejection,
    type SelectedMedia,
  } from "#lib/components/admin/media/index.ts";
  import { Sortable } from "#lib/components/admin/sortable/index.ts";
  import StoreImage from "#lib/components/store-image.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as ToggleGroup from "#lib/components/ui/toggle-group/index.ts";
  import type { Editor as TiptapEditor } from "@tiptap/core";
  import {
    createVerseEditor,
    type JSONContent,
  } from "#lib/editor/verse-editor.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  type Locale = "en" | "ar";
  const described = $derived(
    data.products.filter((product) => product.description?.type),
  );
  // the page's data never changes, so its first value is the one to start from
  const { products } = untrack(() => data);
  let productId = $state(String(products[0]?.id ?? ""));
  let locale = $state<Locale>("en");
  const product = $derived(
    data.products.find((p) => String(p.id) === productId),
  );
  const stored = $derived(
    (locale === "ar" ? product?.descriptionAr : product?.description) as
      JSONContent | null | undefined,
  );

  /** Same keys and values, in any key order. */
  function deepEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (typeof a !== "object" || typeof b !== "object" || !a || !b)
      return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    return (
      keysA.length === keysB.length &&
      keysA.every((key) =>
        deepEqual(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
      )
    );
  }

  let emitted = $state.raw<JSONContent | null>(null);
  // a new document has no edits yet
  $effect(() => {
    void [productId, locale];
    emitted = null;
  });

  // Every stored description through the editor's own factory, untouched: what it emits must be what was stored.
  type RoundTrip = {
    id: number;
    title: string;
    locale: Locale;
    /** deeply equal as stored */
    equal: boolean;
    /** equal once attributes at their schema default are dropped from both */
    equalUpToDefaults: boolean;
  };

  /** The document without attributes at their schema default, which the editor writes onto nodes stored without them. */
  function withoutDefaults(
    json: JSONContent,
    editor: TiptapEditor,
  ): JSONContent {
    const spec =
      editor.schema.nodes[json.type ?? ""]?.spec.attrs ??
      editor.schema.marks[json.type ?? ""]?.spec.attrs ??
      {};
    const attrs = Object.fromEntries(
      Object.entries(json.attrs ?? {}).filter(
        ([key, value]) => !deepEqual(value, spec[key]?.default ?? null),
      ),
    );
    const { attrs: _, content, marks, ...rest } = json;
    return {
      ...rest,
      ...(Object.keys(attrs).length > 0 && { attrs }),
      ...(content && {
        content: content.map((child) => withoutDefaults(child, editor)),
      }),
      ...(marks && {
        marks: marks.map((mark) => ({
          ...withoutDefaults(mark, editor),
          type: mark.type,
        })),
      }),
    };
  }
  let roundTrips = $state.raw<RoundTrip[]>([]);
  onMount(() => {
    const results: RoundTrip[] = [];
    for (const p of data.products) {
      for (const [loc, doc] of [
        ["en", p.description],
        ["ar", p.descriptionAr],
      ] as const) {
        if (!(doc as JSONContent | null)?.type) continue;
        const editor = createVerseEditor({
          element: document.createElement("div"),
          content: doc as JSONContent,
          arabic: loc === "ar",
          uploadImages: async () => [],
        });
        results.push({
          id: p.id,
          title: p.title,
          locale: loc,
          equal: deepEqual(editor.getJSON(), doc),
          equalUpToDefaults: deepEqual(
            withoutDefaults(editor.getJSON(), editor),
            withoutDefaults(doc as JSONContent, editor),
          ),
        });
        editor.destroy();
      }
    }
    roundTrips = results;
  });

  // the picker and the file dropzone share one form's store, as on the product form
  const store = setMediaStore(new MediaStore());
  let picked = $state.raw<SelectedMedia[]>([]);

  let accepted = $state.raw<File[]>([]);
  let rejected = $state.raw<FileRejection[]>([]);

  let media = $state(products.find((p) => p.media.length > 2)?.media ?? []);
  let variants = $state(
    products.find((p) => p.variants.length > 2)?.variants ?? [],
  );
</script>

<main class="mx-auto max-w-6xl space-y-12 px-4 py-10">
  <header class="flex items-center justify-between gap-4">
    <div>
      <h1 class="text-2xl font-semibold">Admin editor and media</h1>
      <p class="text-sm text-muted-foreground">
        The description editor, the media library and drag to reorder, on live
        data. Dev only.
      </p>
    </div>
    <Button
      variant="outline"
      onclick={() => setMode(mode.current === "dark" ? "light" : "dark")}
    >
      {#if mode.current === "dark"}<SunIcon
          data-icon="inline-start"
        />{:else}<MoonIcon data-icon="inline-start" />{/if}
      Theme
    </Button>
  </header>

  <section class="space-y-4" aria-labelledby="editor-heading">
    <h2 id="editor-heading" class="text-lg font-semibold">Editor</h2>
    <div class="flex flex-wrap items-center gap-3">
      <select
        class="h-9 max-w-md rounded-full border bg-input-background px-3 text-sm"
        aria-label="Product"
        bind:value={productId}
      >
        {#each described as p (p.id)}
          <option value={String(p.id)}>{p.id}: {p.title}</option>
        {/each}
      </select>
      <ToggleGroup.Root
        type="single"
        variant="outline"
        spacing={0}
        aria-label="Language"
        bind:value={
          () => locale,
          (next) => {
            if (next) locale = next as Locale;
          }
        }
      >
        <ToggleGroup.Item value="en">English</ToggleGroup.Item>
        <ToggleGroup.Item value="ar" disabled={!product?.descriptionAr}>
          Arabic
        </ToggleGroup.Item>
      </ToggleGroup.Root>
    </div>

    {#key `${productId}-${locale}`}
      <Editor
        content={stored}
        arabic={locale === "ar"}
        label={locale === "ar" ? "Arabic description" : "Description"}
        onUpdate={(json) => (emitted = json)}
      />
    {/key}

    <p class="text-sm" data-testid="emitted-status">
      {#if emitted}
        Emitted JSON {deepEqual(emitted, stored) ? "equals" : "differs from"} the
        stored description.
      {:else}
        No edits yet. Edit, then undo, to compare what the editor emits.
      {/if}
    </p>

    <details class="text-sm">
      <summary class="cursor-pointer">
        Round trip: of {roundTrips.length} stored descriptions,
        {roundTrips.filter((r) => r.equal).length} come back deeply equal and
        {roundTrips.filter((r) => r.equalUpToDefaults).length} equal once attributes
        at their default are set aside
      </summary>
      <table class="mt-2 w-full text-start" data-testid="round-trips">
        <tbody>
          {#each roundTrips as r (`${r.id}-${r.locale}`)}
            <tr class="border-b">
              <td class="py-1 pe-3">{r.id}</td>
              <td class="pe-3">{r.locale}</td>
              <td class="pe-3">
                {r.equal
                  ? "equal"
                  : r.equalUpToDefaults
                    ? "equal but for default attributes"
                    : "DIFFERS"}
              </td>
              <td class="truncate text-muted-foreground">{r.title}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </details>
  </section>

  <section class="space-y-4" aria-labelledby="media-heading">
    <h2 id="media-heading" class="text-lg font-semibold">Media</h2>
    <div class="flex flex-wrap items-center gap-3">
      <MediaDialog onSelect={(media) => (picked = media)} tooltip="Pick media">
        {#snippet trigger({ props })}
          <Button variant="outline" {...props}>
            <ImagesIcon data-icon="inline-start" />
            Open media dialog
          </Button>
        {/snippet}
      </MediaDialog>
      <p class="text-sm text-muted-foreground" data-testid="picked">
        Picked: {picked.map((m) => m.mediaId).join(", ") || "none"}
      </p>
    </div>

    <h3 class="font-medium">File dropzone (uploads)</h3>
    <FileDropzone showFiles uploadButtonVariant="outline" />
    <p class="text-sm text-muted-foreground">
      In the store: {store.selected.map((m) => m.mediaId).join(", ") || "none"}
    </p>

    <h3 class="font-medium">Dropzone alone (checks files, uploads nothing)</h3>
    <Dropzone
      onFiles={(files) => (accepted = files)}
      onReject={(rejections) => (rejected = rejections)}
    />
    <p class="text-sm" data-testid="dropzone-result">
      Accepted: {accepted.map((f) => f.name).join(", ") || "none"}. Rejected: {rejected
        .map((r) => `${r.file.name} (${r.reason})`)
        .join(", ") || "none"}.
    </p>
  </section>

  <section class="space-y-4" aria-labelledby="sortable-heading">
    <h2 id="sortable-heading" class="text-lg font-semibold">Drag to reorder</h2>

    <h3 class="font-medium">Product media, a grid</h3>
    <Sortable
      bind:items={media}
      getKey={(m) => m.mediaId}
      getLabel={(m) => `Media ${m.mediaId}`}
      orientation="grid"
      aria-label="Product media"
      class="flex flex-wrap gap-2"
    >
      {#snippet item(m, { index })}
        <div
          class="relative size-32 overflow-hidden rounded-lg border bg-white"
        >
          <StoreImage
            src={m.url}
            alt={`Media ${m.mediaId}`}
            width={128}
            height={128}
            class="pointer-events-none size-full object-cover"
          />
          {#if index === 0}
            <span
              class="absolute start-2 bottom-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground"
            >
              Thumbnail
            </span>
          {/if}
        </div>
      {/snippet}
    </Sortable>
    <p class="text-sm text-muted-foreground" data-testid="media-order">
      Order: {media.map((m) => m.mediaId).join(", ")}
    </p>

    <h3 class="font-medium">Variants, a list with handles</h3>
    <Sortable
      bind:items={variants}
      getKey={(v) => v.id}
      getLabel={(v) => v.name}
      handle
      aria-label="Variants"
      class="flex max-w-md flex-col gap-2"
      handleClass="size-8"
    >
      {#snippet item(v, { handle })}
        <div class="flex items-center gap-3 rounded-lg border bg-card p-2">
          {@render handle?.()}
          <div class="size-10 overflow-hidden rounded-md border bg-white">
            <StoreImage
              src={v.thumbnail}
              alt={v.name}
              width={40}
              height={40}
              class="size-full object-cover"
            />
          </div>
          <span class="text-sm">{v.name}</span>
        </div>
      {/snippet}
    </Sortable>
    <p class="text-sm text-muted-foreground" data-testid="variant-order">
      Order: {variants.map((v) => v.id).join(", ")}
    </p>
  </section>
</main>
