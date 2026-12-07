<script lang="ts">
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import Spinner from "#lib/components/spinner.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<!-- The graph is a canvas, so the page is pinned to the viewport and the card takes what the title leaves. -->
<PageLayout
  title="Attributes"
  description="Manage, add, and edit your attributes"
  contentWidth="fill"
  contentClass="md:px-9 md:pt-8 md:pb-6"
>
  <!-- The canvas sits on the page so its nodes can take the card surface. -->
  <div class="relative min-h-0 flex-1 overflow-hidden rounded-3xl border p-2">
    <!-- Svelte Flow loads with the canvas, after hydration; the server sends the spinner -->
    {#await import("./attributes-canvas.svelte")}
      {@render loading()}
    {:then { default: AttributesCanvas }}
      <AttributesCanvas
        categories={data.categories}
        attributes={data.attributes}
        connections={data.connections}
      />
    {/await}
  </div>
</PageLayout>

{#snippet loading()}
  <div
    class="relative flex h-full flex-col items-center justify-center gap-1 p-0"
  >
    <Spinner />
    <p class="font-medium">Loading Editor</p>
  </div>
{/snippet}
