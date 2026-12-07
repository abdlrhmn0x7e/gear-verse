<script lang="ts">
  import CheckIcon from "~icons/lucide/check";
  import CopyIcon from "~icons/lucide/copy";

  let { copied }: { copied: boolean } = $props();

  const iconClass =
    "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-150 motion-safe:ease-out";
</script>

<!-- the copy icon, a check while `copied`; the new one fades and scales in -->
{#key copied}
  {#if copied}
    <CheckIcon data-icon="inline-start" class={iconClass} />
  {:else}
    <CopyIcon data-icon="inline-start" class={iconClass} />
  {/if}
{/key}
