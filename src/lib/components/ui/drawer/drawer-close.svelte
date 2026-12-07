<script lang="ts">
  import { DrawerClose } from "@ui-sdk/svelte/drawer";
  import type { ComponentProps } from "svelte";

  let props: ComponentProps<typeof DrawerClose> = $props();
</script>

<DrawerClose {...props} />
