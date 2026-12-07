<script lang="ts">
  import { DrawerTrigger } from "@ui-sdk/svelte/drawer";
  import type { ComponentProps } from "svelte";

  let props: ComponentProps<typeof DrawerTrigger> = $props();
</script>

<DrawerTrigger {...props} />
