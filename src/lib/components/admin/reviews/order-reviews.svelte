<script lang="ts">
  import LinkIcon from "~icons/lucide/link";
  import MessageSquarePlusIcon from "~icons/lucide/message-square-plus";
  import { createQuery } from "@tanstack/svelte-query";
  import { reviewStatus, reviewStatusMap } from "#lib/admin/reviews.ts";
  import Heading from "#lib/components/heading.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { trpc, type RouterOutput } from "#lib/trpc.ts";
  import AddReviewDrawer from "./add-review-drawer.svelte";
  import ReviewDetailsDrawer from "./review-details-drawer.svelte";
  import ReviewLinks from "./review-links.svelte";

  type Item =
    RouterOutput["admin"]["reviews"]["queries"]["findOrderItems"][number];

  /** An order's review links: one for each product the customer has received. */
  let { orderId, phone }: { orderId: number; phone?: string } = $props();

  const items = createQuery(() => ({
    queryKey: ["admin", "reviews", "findOrderItems", orderId],
    queryFn: () => trpc.admin.reviews.queries.findOrderItems.query({ orderId }),
  }));
  const rows = $derived(
    (items.data ?? []).map((item) => ({
      ...item,
      status: item.link && reviewStatus(item.link),
    })),
  );
  const openLinks = $derived(
    rows.flatMap(({ title, link, status }) =>
      link && status === "INVITED" ? [{ title, token: link.token }] : [],
    ),
  );

  // set while the drawer closes too, so it doesn't blank out
  let selected = $state<Item | null>(null);
  let creating = $state(false);
  let adding = $state(false);
</script>

{#if rows.length > 0}
  <section class="space-y-3">
    <Heading level={4}>Reviews</Heading>
    <p class="text-sm text-pretty text-muted-foreground">
      Send the link about 3 days after delivery. Each one works once, for 90
      days.
    </p>
    {#if openLinks.length > 0}
      <ReviewLinks links={openLinks} {phone} />
    {/if}
    <ul class="space-y-2">
      {#each rows.filter(({ status }) => status !== "INVITED") as row (row.productId)}
        <li class="flex items-center justify-between gap-3 text-sm">
          <bdi class="line-clamp-2 min-w-0">{row.title}</bdi>
          {#if row.link && row.status && row.status !== "EXPIRED"}
            <Badge
              variant={reviewStatusMap[row.status].variant}
              href="/admin/reviews?reviewId={row.link.id}"
            >
              {reviewStatusMap[row.status].label}
            </Badge>
          {:else}
            <div class="flex shrink-0 flex-wrap justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onclick={() => {
                  selected = row;
                  adding = true;
                }}
              >
                <MessageSquarePlusIcon data-icon="inline-start" />
                Add review
              </Button>
              <Button
                variant="outline"
                size="sm"
                onclick={() => {
                  selected = row;
                  creating = true;
                }}
              >
                <LinkIcon data-icon="inline-start" />
                {row.link ? "Replace expired link" : "Create link"}
              </Button>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  </section>

  {#if selected}
    {@const item = {
      orderId,
      productId: selected.productId,
      title: selected.title,
    }}
    <ReviewDetailsDrawer bind:open={creating} {item} initial={selected} />
    <AddReviewDrawer bind:open={adding} {item} initial={selected} />
  {/if}
{/if}
