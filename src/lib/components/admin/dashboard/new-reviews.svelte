<script lang="ts">
  import MessageSquareIcon from "~icons/lucide/message-square";
  import type { DashboardRange } from "#server/application/helpers/dashboard-range.ts";
  import { periodLabels } from "#lib/admin/dashboard/format.ts";
  import { reviewStatusMap } from "#lib/admin/reviews.ts";
  import StarRating from "#lib/components/reviews/star-rating.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import type { Dashboard } from "./kpi-cards.svelte";
  import Panel from "./panel.svelte";
  import PanelEmpty from "./panel-empty.svelte";

  /** The latest reviews of the period; each opens where it can be approved. */
  let {
    range,
    reviews,
  }: { range: DashboardRange; reviews: Dashboard["reviews"] } = $props();
</script>

<Panel title="New reviews" link={{ href: "/admin/reviews", label: "Reviews" }}>
  {#if reviews.length === 0}
    <PanelEmpty icon={MessageSquareIcon}>
      No reviews {periodLabels[range]}.
    </PanelEmpty>
  {:else}
    <ul class="flex flex-col divide-y divide-border">
      {#each reviews as review (review.id)}
        <li>
          <a
            href="/admin/reviews?reviewId={review.id}"
            class="block space-y-1 py-2.5 outline-none hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span class="flex items-center gap-2">
              <StarRating rating={review.rating ?? 0} size="sm" />
              <bdi class="truncate text-xs text-muted-foreground">
                {review.authorName}
              </bdi>
              {#if review.status === "PENDING"}
                <Badge variant="warning" class="ms-auto">
                  {reviewStatusMap.PENDING.label}
                </Badge>
              {/if}
            </span>
            <span dir="auto" class="line-clamp-2 text-sm">
              {review.comment}
            </span>
            <span class="block truncate text-xs text-muted-foreground">
              {review.products.map(({ title }) => title).join(", ")}
            </span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</Panel>
