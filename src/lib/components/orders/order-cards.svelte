<script lang="ts">
  import { createInfiniteQuery } from "@tanstack/svelte-query";
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import ChevronRightIcon from "~icons/lucide/chevron-right";
  import LogInIcon from "~icons/lucide/log-in";
  import PencilLineIcon from "~icons/lucide/pencil-line";
  import PackageIcon from "~icons/lucide/package";
  import LoadMore from "#lib/components/load-more.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { openOrder } from "#lib/orders/order-drawer.ts";
  import {
    orderNextStep,
    ORDERS_PAGE_SIZE,
    type OrdersPage,
  } from "#lib/orders/status.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { trpc } from "#lib/trpc.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import { formatDate } from "#lib/utils/format-date.ts";
  import OrderStatusLabel from "./order-status-label.svelte";
  import OrderThumbnail from "./order-thumbnail.svelte";
  import SaveOrdersPrompt from "./save-orders-prompt.svelte";

  const MAX_THUMBNAILS = 4;

  let {
    isGuest,
    firstPage,
  }: {
    isGuest: boolean;
    /** the first page, loaded with the page so the list is in its HTML */
    firstPage: OrdersPage;
  } = $props();

  const orders = createInfiniteQuery(() => ({
    queryKey: ["public", "orders", "getPage", "infinite"],
    queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
      trpc.public.orders.queries.getPage.query({
        pageSize: ORDERS_PAGE_SIZE,
        cursor: pageParam,
      }),
    initialPageParam: undefined,
    getNextPageParam: (lastPage: OrdersPage) =>
      lastPage.nextCursor ?? undefined,
    initialData: { pages: [firstPage], pageParams: [undefined] },
  }));

  const list = $derived(orders.data?.pages.flatMap((page) => page.data) ?? []);

  let sentinel = $state<HTMLDivElement | null>(null);
  $effect(() => {
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) void orders.fetchNextPage();
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  });

  let loginWanted = $state(false);
  let loginOpen = $state(false);
</script>

{#if list.length === 0}
  <div
    class="flex flex-col items-center gap-5 rounded-3xl bg-card px-6 py-16 text-center"
  >
    <PackageIcon class="size-10 text-muted-foreground" stroke-width="1.5" />
    <div class="max-w-sm space-y-1">
      <h2 class="font-medium">{m.orders_empty_title()}</h2>
      <p class="text-sm text-pretty text-muted-foreground">
        {m.orders_empty_description()}
      </p>
    </div>
    <div class="flex flex-col items-center gap-3">
      <Button size="lg" href={localizeHref("/products")}>
        {m.orders_empty_browse()}
        <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
      </Button>
      {#if isGuest}
        <Button
          variant="ghost"
          size="lg"
          onclick={() => {
            loginWanted = true;
            loginOpen = true;
          }}
        >
          <LogInIcon data-icon="inline-start" />
          {m.orders_empty_signIn()}
        </Button>
        {#if loginWanted}
          {#await import("#lib/components/auth/login-dialog.svelte") then { default: LoginDialog }}
            <LoginDialog bind:open={loginOpen} callbackURL="/orders" />
          {/await}
        {/if}
      {/if}
    </div>
  </div>
{:else}
  <div class="flex flex-col gap-6">
    {#if isGuest}
      <SaveOrdersPrompt callbackURL="/orders" />
    {/if}

    {#if list.some((order) => order.status === "DELIVERED" || order.status === "REFUNDED")}
      <Button
        variant="outline"
        class="self-start"
        href={localizeHref("/review")}
      >
        <PencilLineIcon data-icon="inline-start" />
        {m.orders_reviewLatest()}
      </Button>
    {/if}
    <ul class="flex flex-col gap-3">
      {#each list as order (order.id)}
        {@const thumbnails = order.items.slice(0, MAX_THUMBNAILS)}
        {@const hidden = order.items.length - thumbnails.length}
        <li
          class="relative rounded-3xl bg-card p-5 transition-[background-color,scale] duration-150 ease-out hover:bg-accent/60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-[button:active]:bg-accent motion-safe:has-[button:active]:scale-[0.99]"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0">
              <h2 class="font-medium">
                <!-- the button stretches over the card, so the whole card opens the order -->
                <button
                  type="button"
                  onclick={() => openOrder(order.id)}
                  class="cursor-pointer text-start outline-none after:absolute after:inset-0 after:rounded-3xl"
                >
                  {m.orders_orderNumber({ id: String(order.id) })}
                  <span class="sr-only">{m.orders_viewDetails()}</span>
                </button>
              </h2>
              <p class="text-sm text-muted-foreground">
                {m.orders_placed({ date: formatDate(order.createdAt) })}
              </p>
            </div>
            <ChevronRightIcon
              class="mt-0.5 size-5 shrink-0 text-muted-foreground rtl:-scale-x-100"
            />
          </div>

          {#if thumbnails.length > 0}
            <ul class="mt-4 flex gap-2" aria-label={m.orders_items()}>
              {#each thumbnails as item, index (`${item.title}-${index}`)}
                <li>
                  <OrderThumbnail
                    src={item.thumbnailUrl}
                    alt={item.title}
                    size={56}
                  />
                </li>
              {/each}
              {#if hidden > 0}
                <li
                  class="flex size-14 items-center justify-center rounded-xl bg-input-background text-sm font-medium text-muted-foreground tabular-nums"
                >
                  <!-- a sign before a number, so it keeps to the left in Arabic too -->
                  <span dir="ltr">+{hidden}</span>
                  <span class="sr-only"> {m.orders_more()}</span>
                </li>
              {/if}
            </ul>
          {/if}

          <div class="mt-4 space-y-1">
            <OrderStatusLabel status={order.status} />
            <p class="text-sm text-pretty text-muted-foreground">
              {orderNextStep(order.status, order.paymentMethod)}
            </p>
          </div>

          <div
            class="mt-4 flex items-baseline justify-between gap-4 border-t pt-4 text-sm"
          >
            <p class="text-muted-foreground tabular-nums">
              {m.orders_itemCount({ count: order.itemCount })}
            </p>
            <p class="text-end">
              <span class="text-base font-medium tabular-nums">
                {formatCurrency(order.totalPrice)}
              </span>
              {#if order.shippingFee === null && order.status !== "CANCELLED"}
                <span class="text-muted-foreground">
                  {m.orders_plusShipping()}
                </span>
              {/if}
            </p>
          </div>
        </li>
      {/each}
    </ul>

    <LoadMore bind:ref={sentinel} hasNextPage={orders.hasNextPage} />
  </div>
{/if}
