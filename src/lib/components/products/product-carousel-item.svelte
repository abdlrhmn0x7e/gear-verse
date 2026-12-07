<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";

  /** Sized by the carousel's grid columns: the next one peeks on phones. */
  let { class: className, children }: { class?: string; children: Snippet } =
    $props();
</script>

<li class={cn("snap-start", className)}>{@render children()}</li>
