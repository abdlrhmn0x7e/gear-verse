<script lang="ts">
  import Spinner from "./spinner.svelte";

  let {
    hasNextPage,
    ref = $bindable(null),
  }: {
    hasNextPage: boolean;
    /** the sentinel an IntersectionObserver watches to load the next page */
    ref?: HTMLDivElement | null;
  } = $props();
</script>

{#if hasNextPage}
  <div bind:this={ref} class="flex items-center justify-center p-4">
    <Spinner />
  </div>
{/if}
