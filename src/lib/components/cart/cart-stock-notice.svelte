<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import { useQueryClient } from "@tanstack/svelte-query";
  import type { Snippet } from "svelte";
  import LoaderIcon from "~icons/lucide/loader";
  import MinusIcon from "~icons/lucide/minus";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { trpc } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { BACKORDER_LEAD_DAYS, getStockIssue } from "#lib/utils/cart-stock.ts";

  /** Reservations and backorders explain the wait. Only stock shortages need a fix. */
  let {
    item,
    class: className,
  }: {
    item: {
      productId: number;
      productVariantId: number | null;
      quantity: number;
      stock: number | null;
      allowBackorder: boolean;
      comingSoon: boolean;
    };
    class?: string;
  } = $props();

  const queryClient = useQueryClient();
  let pending = $state(false);

  const issue = $derived(getStockIssue(item));
  const stock = $derived(item.stock ?? 0);
  const remove = $derived(issue === "out");

  async function fix() {
    pending = true;
    try {
      const excess = remove ? item.quantity : item.quantity - stock;
      for (let i = 0; i < excess; i++) {
        await trpc.public.carts.mutations.removeItem.mutate({
          productId: item.productId,
          productVariantId: item.productVariantId,
        });
      }
    } catch {
      toast.error(m.cart_stock_fixError());
    } finally {
      await queryClient.invalidateQueries({ queryKey: ["public", "carts"] });
      pending = false;
    }
  }
</script>

{#snippet emphasis(children?: Snippet)}
  <span class="font-medium text-foreground">{@render children?.()}</span>
{/snippet}

{#if issue === "coming-soon"}
  <p class={cn("text-sm text-pretty text-muted-foreground", className)}>
    <ParaglideMessage message={m.cart_stock_comingSoon}>
      {#snippet strong({ children }: { children?: Snippet })}{@render emphasis(
          children,
        )}{/snippet}
    </ParaglideMessage>
  </p>
{:else if issue === "backorder"}
  <p class={cn("text-sm text-pretty text-muted-foreground", className)}>
    {#if stock > 0}
      <ParaglideMessage
        message={m.cart_stock_backorderPartial}
        inputs={{
          stock,
          backorder: item.quantity - stock,
          days: BACKORDER_LEAD_DAYS,
        }}
      >
        {#snippet strong({
          children,
        }: {
          children?: Snippet;
        })}{@render emphasis(children)}{/snippet}
      </ParaglideMessage>
    {:else}
      <ParaglideMessage
        message={m.cart_stock_backorderAll}
        inputs={{ days: BACKORDER_LEAD_DAYS }}
      >
        {#snippet strong({
          children,
        }: {
          children?: Snippet;
        })}{@render emphasis(children)}{/snippet}
      </ParaglideMessage>
    {/if}
  </p>
{:else if issue}
  <div class={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
    <p class="text-sm font-medium text-destructive">
      {remove ? m.cart_stock_out() : m.cart_stock_short({ stock })}
    </p>
    <Button
      type="button"
      variant="outline"
      size="xs"
      onclick={fix}
      disabled={pending}
    >
      {#if pending}
        <LoaderIcon data-icon="inline-start" class="animate-spin" />
      {:else if remove}
        <Trash2Icon data-icon="inline-start" />
      {:else}
        <MinusIcon data-icon="inline-start" />
      {/if}
      {remove ? m.cart_stock_remove() : m.cart_stock_changeTo({ stock })}
    </Button>
  </div>
{/if}
