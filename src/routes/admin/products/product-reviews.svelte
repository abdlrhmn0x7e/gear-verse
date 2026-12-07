<script lang="ts">
  import CheckCircleIcon from "~icons/lucide/check-circle";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { createMutation } from "@tanstack/svelte-query";
  import { invalidateAll } from "$app/navigation";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import StarRating from "#lib/components/reviews/star-rating.svelte";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc, type RouterOutput } from "#lib/trpc.ts";

  type ProductReview =
    RouterOutput["admin"]["reviews"]["queries"]["findAll"][number];

  let { reviews }: { reviews: ProductReview[] } = $props();

  // one dialog for every review; the review stays set while it closes
  let deleting = $state<number | null>(null);
  let open = $state(false);

  const remove = createMutation(() => ({
    mutationFn: (input: { id: number }) =>
      trpc.admin.reviews.mutations.delete.mutate(input),
    onSuccess: () => {
      open = false;
      // the summary loads on the server
      void invalidateAll();
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't delete the review"),
  }));
</script>

{#if reviews.length === 0}
  <p class="text-sm text-muted-foreground">No reviews yet.</p>
{:else}
  <ul class="divide-y rounded-2xl bg-input-background">
    {#each reviews as review (review.id)}
      <li class="flex items-start gap-3 p-4">
        <Avatar.Root class="mt-0.5">
          <Avatar.Image src={review.user?.image ?? undefined} alt={review.user?.name} />
          <Avatar.Fallback>{review.user?.name?.charAt(0)}</Avatar.Fallback>
        </Avatar.Root>

        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span class="font-medium">{review.user?.name}</span>
            {#if review.user?.verifiedPurchaser}
              <Badge variant="success"><CheckCircleIcon />Verified purchaser</Badge>
            {/if}
          </div>
          <StarRating rating={review.rating} size="sm" />
          {#if review.comment}
            <p class="mt-1 text-pretty text-muted-foreground">{review.comment}</p>
          {/if}
        </div>

        <Button
          size="icon"
          variant="destructive-ghost"
          aria-label="Delete review"
          onclick={() => {
            deleting = review.id;
            open = true;
          }}
        >
          <Trash2Icon />
        </Button>
      </li>
    {/each}
  </ul>
{/if}

<ConfirmDialog
  bind:open
  variant="default"
  title="Are you absolutely sure?"
  description="This action cannot be undone. This will permanently delete the Review and remove its data from our servers."
  confirmLabel="Continue"
  pending={remove.isPending}
  disabled={deleting === null}
  onConfirm={() => deleting !== null && remove.mutate({ id: deleting })}
/>
