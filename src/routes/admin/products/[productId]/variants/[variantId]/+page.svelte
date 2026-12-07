<script lang="ts">
  import TriangleAlertIcon from "~icons/lucide/triangle-alert";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import Heading from "#lib/components/heading.svelte";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Card from "#lib/components/ui/card/index.ts";
  import { Separator } from "#lib/components/ui/separator/index.ts";
  import type { PageProps } from "./$types";
  import VariantForm from "./variant-form.svelte";

  let { data }: PageProps = $props();
</script>

<PageLayout
  title="Variant Details"
  description="View and edit the details of this product variant"
  parent={{ title: data.product.title, href: `/admin/products/${data.productId}` }}
  contentWidth="reading"
>
  <div class="fixed inset-x-0 top-0 z-50 border-b bg-primary/80 px-2 py-2 sm:hidden">
    <div class="flex items-center justify-center gap-2">
      <TriangleAlertIcon class="size-4 shrink-0 text-primary-foreground" />
      <p class="text-sm text-primary-foreground">
        This page works best on a larger screen.
      </p>
    </div>
  </div>

  <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
    <Card.Root class="h-fit">
      <Card.Header>
        <div class="flex gap-4">
          <ImageWithFallback
            src={data.product.thumbnailUrl}
            alt="Product Thumbnail"
            width={256}
            height={256}
            class="size-24"
          />
          <div class="flex flex-1 flex-col">
            <Heading level={4}>{data.product.title}</Heading>
            <p class="text-muted-foreground">{data.product.variants.length} variants</p>
          </div>
        </div>
      </Card.Header>

      <Separator />

      <Card.Content class="space-y-2">
        <Heading level={4}>Related Variants</Heading>
        {#each data.product.variants as variant (variant.id)}
          {@const current = variant.id === data.variantId}
          <Button
            variant="link"
            class="w-full justify-start"
            href={current ? undefined : `/admin/products/${data.productId}/variants/${variant.id}`}
            disabled={current}
          >
            <ImageWithFallback
              src={variant.thumbnailUrl ?? ""}
              alt="Variant Thumbnail"
              width={64}
              height={64}
              class="size-8"
            />
            <p class="text-sm">
              {Object.values(variant.options)
                .map((option) => option.value)
                .join(" / ")}
            </p>
          </Button>
        {/each}
      </Card.Content>
    </Card.Root>

    {#key data.variantId}
      <VariantForm variant={data.variant} class="col-span-2" />
    {/key}
  </div>
</PageLayout>
