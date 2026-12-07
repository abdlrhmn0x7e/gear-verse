<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";

  let { class: className, children }: { class?: string; children: Snippet } =
    $props();
</script>

<li class={cn("w-[80vw] shrink-0 snap-start md:w-auto", className)}>
  {@render children()}
</li>
