<script lang="ts">
  import * as Dialog from "#lib/components/ui/dialog/index.js";
  import * as Drawer from "#lib/components/ui/drawer/index.js";
  import type { ComponentProps } from "svelte";
  import { isMobile } from "./context";

  let props: ComponentProps<typeof Dialog.Body> = $props();
</script>

{#if isMobile()}
  <Drawer.Body {...props as ComponentProps<typeof Drawer.Body>} />
{:else}
  <Dialog.Body {...props} />
{/if}
