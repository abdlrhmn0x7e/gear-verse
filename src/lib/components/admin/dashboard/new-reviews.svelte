<script lang="ts">
  import MessageSquareIcon from "~icons/lucide/message-square";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { invalidateAll } from "$app/navigation";
  import type { DashboardRange } from "#server/application/helpers/dashboard-range.ts";
  import { periodLabels } from "#lib/admin/dashboard/format.ts";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import StarRating from "#lib/components/reviews/star-rating.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import type { Dashboard } from "./kpi-cards.svelte";
  import Panel from "./panel.svelte";
  import PanelEmpty from "./panel-empty.svelte";

  /** The latest reviews of the period, to read and, if they break the rules, delete. */
  let {
    range,
    reviews,
  }: { range: DashboardRange; reviews: Dashboard["reviews"] } = $props();

  // one dialog for every row; the review stays set while it closes
  let selected = $state<number | null>(null);
  let open = $state(false);
  let deleting = $state(false);

  async function deleteReview(id: number) {
    deleting = true;
    const [{ trpc }, { toast }] = await Promise.all([
      import("#lib/trpc.ts"),
      import("#lib/components/ui/toast/index.ts"),
    ]);
    try {
      await trpc.admin.reviews.mutations.delete.mutate({ id });
      toast.success("Review deleted");
      open = false;
      await invalidateAll();
    } catch {
      toast.error("Couldn't delete the review. Try again.");
    } finally {
      deleting = false;
    }
  }
</script>

<Panel title="New reviews">
  {#if reviews.length === 0}
    <PanelEmpty icon={MessageSquareIcon}>
      No reviews {periodLabels[range]}.
    </PanelEmpty>
  {:else}
    <ul class="flex flex-col divide-y divide-border">
      {#each reviews as review (review.id)}
        <li class="flex items-start gap-2 py-2.5">
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center gap-2">
              <StarRating rating={review.rating} size="sm" />
              <span class="truncate text-xs text-muted-foreground">
                {review.authorName ?? "A customer"}
              </span>
            </div>
            <p class="line-clamp-2 text-sm">{review.comment}</p>
            <p class="truncate text-xs text-muted-foreground">
              {review.productTitle}
            </p>
          </div>
          <Button
            size="icon-sm"
            variant="destructive-ghost"
            class="-mr-1.5 shrink-0"
            aria-label="Delete review"
            disabled={deleting && selected === review.id}
            onclick={() => {
              selected = review.id;
              open = true;
            }}
          >
            <Trash2Icon />
          </Button>
        </li>
      {/each}
    </ul>
  {/if}
</Panel>

<ConfirmDialog
  bind:open
  title="Are you absolutely sure?"
  description="This action cannot be undone. This will permanently delete the review and remove its data from our servers."
  confirmLabel="Continue"
  confirmIcon={Trash2Icon}
  pending={deleting}
  onConfirm={() => selected !== null && deleteReview(selected)}
/>
