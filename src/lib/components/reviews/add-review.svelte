<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import PencilLineIcon from "~icons/lucide/pencil-line";
  import SendIcon from "~icons/lucide/send";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { withSession } from "#lib/products/cart.ts";
  import { trpc } from "#lib/trpc.ts";
  import type { ReviewFormValues } from "./review-form.svelte";

  /** The review form waits behind a button, so it never crowds the reviews themselves; its code loads on first open. */
  let { productId, onChange }: { productId: number; onChange: () => void } =
    $props();

  let open = $state(false);
  let opened = $state(false);

  const createReview = createMutation(() => ({
    mutationFn: (values: ReviewFormValues) =>
      withSession(() =>
        trpc.public.reviews.mutations.create.mutate({ productId, ...values }),
      ),
    onSuccess: () => {
      open = false;
      onChange();
      toast.success(m.products_reviews_created());
    },
  }));
</script>

<Button
  variant="outline"
  size="lg"
  aria-haspopup="dialog"
  aria-expanded={open}
  onclick={() => {
    opened = true;
    open = true;
  }}
>
  <PencilLineIcon data-icon="inline-start" />
  {m.products_reviews_write()}
</Button>

{#if opened}
  {#await import("./review-form-dialog.svelte") then { default: ReviewFormDialog }}
    <ReviewFormDialog
      bind:open
      title={m.products_reviews_write()}
      description={m.products_reviews_writeDescription()}
      submitLabel={m.products_reviews_post()}
      submitIcon={SendIcon}
      pending={createReview.isPending}
      onSubmit={(values) => createReview.mutate(values)}
    />
  {/await}
{/if}
