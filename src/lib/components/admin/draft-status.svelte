<script lang="ts">
  import CloudIcon from "~icons/lucide/cloud";
  import Spinner from "./spinner.svelte";

  /** "Saving..." while a draft is being written, then when it was last saved. */
  let { lastSaved, saving }: { lastSaved: Date | null; saving: boolean } =
    $props();

  function ago(date: Date) {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 5) return "just now";
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ago`;
  }
</script>

<div
  class="flex items-center gap-1.5 text-xs text-muted-foreground transition-opacity {saving
    ? 'animate-pulse'
    : ''}"
>
  {#if saving}
    <Spinner class="size-3" />
    <span>Saving...</span>
  {:else if lastSaved}
    <CloudIcon class="size-3" />
    <span>Saved {ago(lastSaved)}</span>
  {/if}
</div>
