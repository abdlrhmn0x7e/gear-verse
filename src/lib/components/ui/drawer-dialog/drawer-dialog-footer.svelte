<script lang="ts">
  import * as Dialog from "#lib/components/ui/dialog/index.js";
  import * as Drawer from "#lib/components/ui/drawer/index.js";
  import type { ComponentProps } from "svelte";
  import { isMobile } from "./context";

  let props: ComponentProps<typeof Dialog.Footer> = $props();
</script>

{#if isMobile()}
  <Drawer.Footer {...props as ComponentProps<typeof Drawer.Footer>} />
{:else}
  <Dialog.Footer {...props} />
{/if}
