<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import TrashIcon from "~icons/tabler/trash";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { trpc } from "#lib/trpc.ts";

  let { id, onChange }: { id: number; onChange: () => void } = $props();

  let open = $state(false);
  let opened = $state(false);

  const deleteReview = createMutation(() => ({
    mutationFn: () => trpc.public.reviews.mutations.delete.mutate({ id }),
    onSuccess: () => {
      open = false;
      onChange();
    },
    onError: () => toast.error(m.products_reviews_deleteError()),
  }));
</script>

<Button
  size="icon"
  variant="destructive-ghost"
  aria-label={m.products_reviews_delete()}
  aria-haspopup="dialog"
  aria-expanded={open}
  onclick={() => {
    opened = true;
    open = true;
  }}
>
  <TrashIcon />
</Button>

{#if opened}
  {#await import("./delete-review-dialog.svelte") then { default: DeleteReviewDialog }}
    <DeleteReviewDialog
      bind:open
      pending={deleteReview.isPending}
      onConfirm={() => deleteReview.mutate()}
    />
  {/await}
{/if}
