<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import PencilIcon from "~icons/lucide/pencil";
  import SaveIcon from "~icons/lucide/save";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { trpc } from "#lib/trpc.ts";
  import type { ReviewFormValues } from "./review-form.svelte";

  let {
    review,
    productTitle,
    open = $bindable(false),
    onChange,
  }: {
    productTitle: string;
    open?: boolean;
    review: { id: number; rating: number; comment: string };
    onChange: () => void;
  } = $props();

  let opened = $state(false);
  $effect(() => {
    if (open) opened = true;
  });

  const updateReview = createMutation(() => ({
    mutationFn: (values: ReviewFormValues) =>
      trpc.public.reviews.mutations.update.mutate({ id: review.id, ...values }),
    onSuccess: () => {
      open = false;
      onChange();
      toast.success(m.products_reviews_updated());
    },
    onError: () => toast.error(m.products_reviews_saveError()),
  }));
</script>

<Button
  variant="ghost"
  size="icon"
  aria-label={m.products_reviews_edit()}
  aria-haspopup="dialog"
  aria-expanded={open}
  onclick={() => (open = true)}
>
  <PencilIcon />
</Button>

{#if opened}
  {#await import("./review-form-dialog.svelte") then { default: ReviewFormDialog }}
    <ReviewFormDialog
      bind:open
      id={review.id}
      defaultValues={{ rating: review.rating, comment: review.comment }}
      title={m.products_reviews_editTitle()}
      description={productTitle}
      submitLabel={m.products_reviews_save()}
      submitIcon={SaveIcon}
      pending={updateReview.isPending}
      onSubmit={(values) => updateReview.mutate(values)}
    />
  {/await}
{/if}
