<script lang="ts">
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import type { ComponentProps } from "svelte";
  import { isMobile } from "./context";

  let props: ComponentProps<typeof Dialog.Description> = $props();
</script>

{#if isMobile()}
  <Drawer.Description {...props as ComponentProps<typeof Drawer.Description>} />
{:else}
  <Dialog.Description {...props} />
{/if}
