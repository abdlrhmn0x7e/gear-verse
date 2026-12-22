<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import WhatsappIcon from "~icons/tabler/brand-whatsapp";
  import ShoppingBagXIcon from "~icons/tabler/shopping-bag-x";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import StoreImage from "#lib/components/store-image.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { getLocale, localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { RouterOutput } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";

  type Product =
    RouterOutput["public"]["products"]["queries"]["getPage"]["data"][number];

  let {
    products,
    pending,
    error,
    title,
    highlighted = null,
    onHighlight,
    onNavigate,
    class: className,
  }: {
    products: Product[] | undefined;
    pending: boolean;
    error: boolean;
    /** what was searched for, offered as a request when nothing matches */
    title: string;
    /** the result the arrow keys are on */
    highlighted?: number | null;
    onHighlight?: (index: number) => void;
    onNavigate: () => void;
    class?: string;
  } = $props();

  const locale = getLocale();
  const item = $derived(title.trim());
</script>

{#if pending}
  <ul class="flex flex-col gap-2">
    {#each [0, 1, 2, 3] as index (index)}
      <li class="relative h-16 w-full"><Skeleton class="size-full" /></li>
    {/each}
  </ul>
{:else if error}
  <Empty.Root class="gap-0">
    <Empty.Header>
      <Empty.Media variant="icon"><ShoppingBagXIcon /></Empty.Media>
      <Empty.Title>{m.products_search_errorTitle()}</Empty.Title>
      <Empty.Description>{m.products_search_errorBody()}</Empty.Description>
    </Empty.Header>
  </Empty.Root>
{:else if products?.length === 0}
  <!-- no match still ends in a way forward: request what was searched for on WhatsApp -->
  <Empty.Root class="gap-0">
    <Empty.Header>
      <Empty.Media variant="icon"><ShoppingBagXIcon /></Empty.Media>
    </Empty.Header>
    <Empty.Title>{m.products_search_emptyTitle()}</Empty.Title>
    <Empty.Description>{m.products_search_emptyBody()}</Empty.Description>
    <Button
      variant="outline"
      class="mt-6 max-w-full"
      href="/request?item={encodeURIComponent(item)}"
      target="_blank"
      rel="noopener"
    >
      <WhatsappIcon data-icon="inline-start" stroke-width="1.75" />
      <span class="truncate">
        <ParaglideMessage message={m.products_search_request} inputs={{ item }}>
          {#snippet bdi({ children })}<bdi>
              {@render children?.()}
            </bdi>{/snippet}
        </ParaglideMessage>
      </span>
    </Button>
  </Empty.Root>
{:else if products}
  <ul class={cn("flex min-h-0 flex-1 flex-col gap-1", className)}>
    {#each products as product, index (product.id)}
      <li class="relative" onpointerover={() => onHighlight?.(index)}>
        <a
          href={localizeHref(`/products/${product.slug}`)}
          onclick={onNavigate}
          class="relative z-10 flex items-center gap-3 rounded-xl p-1"
        >
          <div
            class="image-well size-16 shrink-0 overflow-hidden rounded-lg outline-1 -outline-offset-1 outline-image-outline"
          >
            <StoreImage
              src={product.thumbnailUrl ?? ""}
              alt={product.title}
              width={128}
              height={128}
              class="size-full rounded-none border-none bg-transparent object-contain"
            />
          </div>

          <div class="flex size-full min-w-0 flex-1 flex-col">
            <div class="flex items-baseline justify-between gap-3">
              <!-- titles are stored in English; isolated so their punctuation stays put in Arabic -->
              <p class="text-sm font-medium text-foreground">
                <bdi>{product.title}</bdi>
              </p>
              <p class="shrink-0 text-sm font-medium tabular-nums">
                {formatCurrency(product.price)}
              </p>
            </div>
            {#if product.comingSoon}
              <Badge variant="brand">{m.products_stock_comingSoon()}</Badge>
            {/if}
            <p
              dir="auto"
              class="line-clamp-2 flex-1 overflow-hidden text-sm text-muted-foreground"
              {...localizedCopyProps(locale, product.fallback.summary)}
            >
              {product.summary}
            </p>
          </div>
        </a>
        {#if highlighted === index}
          <div class="absolute inset-0 rounded-xl bg-accent"></div>
        {/if}
      </li>
    {/each}
  </ul>
{/if}
