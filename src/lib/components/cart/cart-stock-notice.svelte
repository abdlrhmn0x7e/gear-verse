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

  /**
   * Flags a cart line that can't be bought as is and offers the fix: remove it when none is left, or bring it down to
   * what is left. The cart only removes one unit per call, so the fix repeats it. A backorder line can be bought, so it
   * only says how many units wait on sourcing.
   */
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
    };
    class?: string;
  } = $props();

  const queryClient = useQueryClient();
  let pending = $state(false);

  const issue = $derived(getStockIssue(item));
  const stock = $derived(item.stock ?? 0);

  async function fix() {
    pending = true;
    try {
      const excess = issue === "out" ? item.quantity : item.quantity - stock;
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

{#if issue === "backorder"}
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
        {#snippet strong({ children })}{@render emphasis(children)}{/snippet}
      </ParaglideMessage>
    {:else}
      <ParaglideMessage
        message={m.cart_stock_backorderAll}
        inputs={{ days: BACKORDER_LEAD_DAYS }}
      >
        {#snippet strong({ children })}{@render emphasis(children)}{/snippet}
      </ParaglideMessage>
    {/if}
  </p>
{:else if issue}
  <div class={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
    <p class="text-sm font-medium text-destructive">
      {issue === "out" ? m.cart_stock_out() : m.cart_stock_short({ stock })}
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
      {:else if issue === "out"}
        <Trash2Icon data-icon="inline-start" />
      {:else}
        <MinusIcon data-icon="inline-start" />
      {/if}
      {issue === "out"
        ? m.cart_stock_remove()
        : m.cart_stock_changeTo({ stock })}
    </Button>
  </div>
{/if}
