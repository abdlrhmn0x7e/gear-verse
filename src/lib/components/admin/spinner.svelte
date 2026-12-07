<script lang="ts">
  import LoaderIcon from "~icons/lucide/loader";
  import { cn } from "#lib/utils/cn.ts";

  let { class: className }: { class?: string } = $props();
</script>

<LoaderIcon class={cn("size-4 animate-spin", className)} />
