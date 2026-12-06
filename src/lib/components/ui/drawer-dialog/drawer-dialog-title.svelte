<script lang="ts">
  import * as Dialog from "#lib/components/ui/dialog/index.js";
  import * as Drawer from "#lib/components/ui/drawer/index.js";
  import type { ComponentProps } from "svelte";
  import { isMobile } from "./context";

  let props: ComponentProps<typeof Dialog.Title> = $props();
</script>

{#if isMobile()}
  <Drawer.Title {...props as ComponentProps<typeof Drawer.Title>} />
{:else}
  <Dialog.Title {...props} />
{/if}
