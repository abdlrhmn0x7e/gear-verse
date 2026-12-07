<script lang="ts">
  import ArrowUpRightIcon from "~icons/lucide/arrow-up-right";
  import TriangleAlertIcon from "~icons/lucide/triangle-alert";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import type { PageProps } from "./$types";
  import EditProduct from "./edit-product.svelte";

  let { data }: PageProps = $props();
</script>

<PageLayout
  title="Edit {data.product.title}"
  description="Let's get this product looking good alright?"
  parent={{ title: "Products", href: "/admin/products" }}
  contentWidth="reading"
>
  {#snippet titleContent()}
    <!-- the saved state, the reference's status pill beside the title -->
    <span
      class="inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-2 text-xs shadow-(--control-shadow)"
    >
      <span
        aria-hidden="true"
        class={data.product.published
          ? "size-1.5 rounded-full bg-success"
          : "size-1.5 rounded-full bg-muted-foreground"}
      ></span>
      {data.product.published ? "Published" : "Draft"}
    </span>
  {/snippet}
  {#snippet actions()}
    <!-- the last saved state, drafts included -->
    <Button
      variant="outline"
      href="/products/{data.product.slug}/preview"
      target="_blank"
      rel="noopener"
    >
      Preview in store
      <ArrowUpRightIcon data-icon="inline-end" />
    </Button>
  {/snippet}

  <div class="fixed inset-x-0 top-0 z-50 border-b bg-primary/80 px-2 py-2 sm:hidden">
    <div class="flex items-center justify-center gap-2">
      <TriangleAlertIcon class="size-4 shrink-0 text-primary-foreground" />
      <p class="text-sm text-primary-foreground">
        This page works best on a larger screen.
      </p>
    </div>
  </div>

  {#key data.product.id}
    <EditProduct product={data.product} />
  {/key}
</PageLayout>
