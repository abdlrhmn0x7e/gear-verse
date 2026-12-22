<script lang="ts">
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import type { ComponentProps } from "svelte";
  import { isDrawer } from "./context";

  let props: ComponentProps<typeof Dialog.Description> = $props();
</script>

{#if isDrawer()}
  <Drawer.Description {...props as ComponentProps<typeof Drawer.Description>} />
{:else}
  <Dialog.Description {...props} />
{/if}
