<script lang="ts">
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import type { ComponentProps } from "svelte";
  import { isDrawer } from "./context";

  let props: ComponentProps<typeof Dialog.Title> = $props();
</script>

{#if isDrawer()}
  <Drawer.Title {...props as ComponentProps<typeof Drawer.Title>} />
{:else}
  <Dialog.Title {...props} />
{/if}
