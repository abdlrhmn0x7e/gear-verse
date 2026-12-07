<script lang="ts">
  import type { Snippet } from "svelte";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { m } from "#lib/paraglide/messages.js";

  /** Bottom sheet that hosts the same filter panel the desktop side column shows. Loaded on the first open. */
  let {
    open = $bindable(false),
    children,
  }: { open?: boolean; children: Snippet } = $props();
</script>

<Drawer.Root bind:open>
  <Drawer.Content class="p-4">
    <Drawer.Header class="px-4 text-start">
      <Drawer.Title class="text-title">{m.products_filters_title()}</Drawer.Title>
      <Drawer.Description class="sr-only">
        {m.products_filters_description()}
      </Drawer.Description>
    </Drawer.Header>
    <Drawer.Body class="px-4 pb-8">{@render children()}</Drawer.Body>
  </Drawer.Content>
</Drawer.Root>
