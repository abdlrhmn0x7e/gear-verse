<script lang="ts">
  import {
    createMutation,
    createQuery,
    useQueryClient,
  } from "@tanstack/svelte-query";
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import BadgeCheckIcon from "~icons/lucide/badge-check";
  import BanknoteIcon from "~icons/lucide/banknote";
  import LockIcon from "~icons/lucide/lock";
  import ShoppingBagIcon from "~icons/lucide/shopping-bag";
  import TruckIcon from "~icons/lucide/truck";
  import XIcon from "~icons/lucide/x";
  import { account } from "#lib/components/auth/account.svelte.ts";
  import StoreImage from "#lib/components/store-image.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { isMobile } from "#lib/hooks/is-mobile.svelte.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { trpc, type RouterInput } from "#lib/trpc.ts";
  import { blocksCheckout } from "#lib/utils/cart-stock.ts";
  import { customerErrorMessage } from "#lib/utils/customer-error-message.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import CartStockNotice from "./cart-stock-notice.svelte";
  import { cartQuery } from "./cart-query.ts";
  import QuantityStepper from "./quantity-stepper.svelte";

  let { open = $bindable(false) }: { open?: boolean } = $props();

  const mobile = isMobile();
  const queryClient = useQueryClient();

  // without a session there is no cart yet; it shows as loading until the session arrives
  const cart = createQuery(() => ({
    ...cartQuery,
    enabled: account.user !== null,
  }));

  type CartLine = RouterInput["public"]["carts"]["mutations"]["removeItem"];
  const mutationOptions = {
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["public", "carts"] }),
    onError: (error: Parameters<typeof customerErrorMessage>[0]) =>
      toast.error(customerErrorMessage(error, m.cart_updateError())),
  };
  const removeItem = createMutation(() => ({
    mutationFn: (line: CartLine) =>
      trpc.public.carts.mutations.removeItem.mutate(line),
    ...mutationOptions,
  }));
  const addItem = createMutation(() => ({
    mutationFn: (line: CartLine) =>
      trpc.public.carts.mutations.addItem.mutate(line),
    ...mutationOptions,
  }));

  const loading = $derived(account.pending || cart.isPending);
  const items = $derived(cart.data?.items ?? []);
  const itemCount = $derived(
    items.reduce((sum, item) => sum + item.quantity, 0),
  );
  const subtotal = $derived(
    items.reduce((sum, item) => sum + (item.price ?? 0) * item.quantity, 0),
  );
  const pending = $derived(removeItem.isPending || addItem.isPending);
  // checkout would fail on these lines, so the way there stays shut until each one is fixed
  const hasStockIssues = $derived(items.some(blocksCheckout));

  const promises = [
    { icon: TruckIcon, title: m.common_trust_delivery_title },
    { icon: BadgeCheckIcon, title: m.common_trust_originals_title },
    { icon: BanknoteIcon, title: m.common_trust_cod_title },
  ];
</script>

<!-- open follows ?cart=true, so a link out of the drawer closes it by leaving the URL behind -->
<Drawer.Root swipeDirection={mobile.current ? "down" : "right"} bind:open>
  <Drawer.Content class="p-6">
    <Drawer.Header class="relative px-2 pt-2 md:text-start">
      <!-- a side drawer has no handle to swipe, so it needs a visible way out -->
      {#if !mobile.current}
        <Drawer.Close
          class="absolute end-0 top-1"
          render={closeButton}
          aria-label={m.cart_close()}
        />
      {/if}
      <Drawer.Title class="text-title">{m.cart_title()}</Drawer.Title>
      <Drawer.Description>
        {loading ? m.cart_loading() : m.cart_count({ count: itemCount })}
      </Drawer.Description>
    </Drawer.Header>

    {#if loading}
      <div class="flex-1 divide-y px-2" aria-hidden="true">
        {#each [0, 1] as index (index)}
          <div class="flex gap-4 py-4">
            <Skeleton class="size-16 shrink-0 rounded-xl sm:size-20" />
            <div class="flex flex-1 flex-col gap-2 pt-1">
              <Skeleton class="h-4 w-3/4" />
              <Skeleton class="h-4 w-1/3" />
            </div>
          </div>
        {/each}
      </div>
    {:else if items.length > 0}
      <ul class="min-h-0 flex-1 scroll-fade divide-y overflow-y-auto px-2">
        {#each items as item (`${item.productId}-${item.productVariantId}`)}
          {@const line = {
            productId: item.productId,
            productVariantId: item.productVariantId,
          }}
          <li class="flex gap-4 py-4">
            <div
              class="image-well size-16 shrink-0 overflow-hidden rounded-xl outline-1 -outline-offset-1 outline-image-outline sm:size-20"
            >
              <StoreImage
                src={item.thumbnailUrl}
                alt=""
                width={160}
                height={160}
                class="size-full rounded-none border-none object-contain"
              />
            </div>

            <!-- the price sits on the stepper row so the title gets the full width, even on a phone -->
            <div class="flex min-w-0 flex-1 flex-col gap-3">
              <div class="min-w-0">
                <p class="line-clamp-2 text-sm font-medium">
                  <bdi>{item.title}</bdi>
                </p>
                {#if item.values && item.values.length > 0}
                  <p class="text-sm text-muted-foreground capitalize">
                    <bdi>{item.values.join(", ")}</bdi>
                  </p>
                {/if}
                <CartStockNotice {item} class="mt-1" />
              </div>

              <div class="flex items-center justify-between gap-4">
                <QuantityStepper
                  quantity={item.quantity}
                  itemLabel={item.title ?? m.cart_itemFallback()}
                  {pending}
                  canIncrement={item.allowBackorder ||
                    (item.stock ?? 0) > item.quantity}
                  onDecrement={() => removeItem.mutate(line)}
                  onIncrement={() => addItem.mutate(line)}
                />
                <p class="text-sm font-medium tabular-nums">
                  {formatCurrency((item.price ?? 0) * item.quantity)}
                </p>
              </div>
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <div
        class="flex flex-1 flex-col items-center justify-center gap-4 px-2 py-16 text-center"
      >
        <ShoppingBagIcon
          class="size-10 text-muted-foreground"
          stroke-width="1.5"
        />
        <div class="space-y-1">
          <p class="font-medium">{m.cart_empty_title()}</p>
          <p class="text-sm text-pretty text-muted-foreground">
            {m.cart_empty_description()}
          </p>
        </div>
        <Button variant="outline" href={localizeHref("/products")}>
          {m.cart_empty_browse()}
          <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
        </Button>
      </div>
    {/if}

    {#if !loading && items.length > 0}
      <Drawer.Footer class="mx-2 gap-4 border-t px-0 pt-5 pb-2">
        <div class="flex items-baseline justify-between">
          <span class="text-sm text-muted-foreground">{m.cart_subtotal()}</span>
          <span class="text-lg font-medium tabular-nums">
            {formatCurrency(subtotal)}
          </span>
        </div>

        {#if hasStockIssues}
          <p class="text-sm text-pretty text-muted-foreground">
            {m.cart_fixToCheckout()}
          </p>
          <Button size="xl" class="w-full" disabled>
            <LockIcon data-icon="inline-start" />
            {m.cart_checkout()}
          </Button>
        {:else}
          <Button size="xl" class="w-full" href={localizeHref("/checkout")}>
            <LockIcon data-icon="inline-start" />
            {m.cart_checkout()}
          </Button>
        {/if}

        <ul class="flex flex-col gap-2 text-sm text-muted-foreground">
          {#each promises as promise (promise.title)}
            <li class="flex items-center gap-2">
              <promise.icon class="size-4 shrink-0" stroke-width="1.5" />
              {promise.title()}
            </li>
          {/each}
        </ul>
      </Drawer.Footer>
    {/if}
  </Drawer.Content>
</Drawer.Root>

{#snippet closeButton({ props }: { props: Record<string, unknown> })}
  <Button variant="ghost" size="icon" {...props}>
    <XIcon />
  </Button>
{/snippet}
