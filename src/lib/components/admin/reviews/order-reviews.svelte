<script lang="ts">
  import LinkIcon from "~icons/lucide/link";
  import MessageSquarePlusIcon from "~icons/lucide/message-square-plus";
  import { createQuery } from "@tanstack/svelte-query";
  import {
    reviewStatus,
    reviewStatusMap,
    type ReviewRow,
  } from "#lib/admin/reviews.ts";
  import Heading from "#lib/components/heading.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import type { ReviewDetails } from "#lib/schemas/entities/reviews.ts";
  import { trpc } from "#lib/trpc.ts";
  import AddReviewDrawer from "./add-review-drawer.svelte";
  import ReviewDetailsDrawer from "./review-details-drawer.svelte";
  import ReviewLinks from "./review-links.svelte";

  type Link = Pick<ReviewRow, "id" | "status" | "token" | "expiresAt">;
  /** What a link can ask about: one product, or with a null `productId` the whole order. */
  type Subject = ReviewDetails & {
    productId: number | null;
    title: string;
    titles: string[];
    link: Link | null;
  };

  /**
   * An order's review links: one for each product the customer has received and, when there are several, one for all of
   * them together. The customer uses one kind or the other, so a review of either kind hides the other.
   */
  let { orderId, phone }: { orderId: number; phone?: string } = $props();

  const links = createQuery(() => ({
    queryKey: ["admin", "reviews", "findOrderLinks", orderId],
    queryFn: () => trpc.admin.reviews.queries.findOrderLinks.query({ orderId }),
  }));
  const isOpen = ({ link }: Subject) =>
    !!link && reviewStatus(link) === "INVITED";
  const isWritten = ({ link }: Subject) => !!link && link.status !== "INVITED";

  const items = $derived<Subject[]>(
    (links.data?.items ?? []).map((item) => ({
      ...item,
      titles: [item.title],
    })),
  );
  const joint = $derived.by<Subject | null>(() => {
    const link = links.data?.joint ?? null;
    if (!link && items.length < 2) return null;
    // a link covers what the customer had when it was made
    const titles = (link?.products ?? items).map(({ title }) => title);
    return {
      productId: null,
      title:
        titles.length === 2
          ? "Both items together"
          : `All ${titles.length} items together`,
      titles,
      link,
      orderType: items.some(({ orderType }) => orderType === "BACKORDER")
        ? "BACKORDER"
        : "IN_STOCK",
      confirmedOn: items[0]?.confirmedOn ?? null,
      // the day the last of them arrived
      deliveredOn:
        items
          .flatMap(({ deliveredOn }) => deliveredOn ?? [])
          .sort()
          .at(-1) ?? null,
    };
  });
  const groups = $derived(
    [
      joint && !items.some(isWritten) ? [joint] : [],
      joint && isWritten(joint) ? [] : items,
    ].filter((group) => group.length > 0),
  );

  // set while the drawer closes too, so it doesn't blank out
  let selected = $state<Subject | null>(null);
  let creating = $state(false);
  let adding = $state(false);
</script>

{#if groups.length > 0}
  <section class="space-y-3">
    <Heading level={4}>Reviews</Heading>
    <p class="text-sm text-pretty text-muted-foreground">
      Send the link about 3 days after delivery. Each one works once, for 90
      days.
      {#if groups.length > 1}
        Ask for one review of the whole order, or one for each item.
      {/if}
    </p>
    {#each groups as group (group[0]?.productId)}
      {@const open = group.filter(isOpen)}
      {#if open.length > 0}
        <ReviewLinks
          links={open.flatMap(({ title, titles, link }) =>
            link ? [{ title, titles, token: link.token }] : [],
          )}
          {phone}
        />
      {/if}
      <ul class="space-y-2 empty:hidden">
        {#each group.filter((subject) => !isOpen(subject)) as subject (subject.productId)}
          <li class="flex items-center justify-between gap-3 text-sm">
            <bdi class="line-clamp-2 min-w-0">{subject.title}</bdi>
            {#if subject.link && isWritten(subject)}
              {@const status = reviewStatusMap[reviewStatus(subject.link)]}
              <Badge
                variant={status.variant}
                href="/admin/reviews?reviewId={subject.link.id}"
              >
                {status.label}
              </Badge>
            {:else}
              <div class="flex shrink-0 flex-wrap justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onclick={() => {
                    selected = subject;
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
                    selected = subject;
                    creating = true;
                  }}
                >
                  <LinkIcon data-icon="inline-start" />
                  {subject.link ? "Replace expired link" : "Create link"}
                </Button>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {/each}
  </section>

  {#if selected}
    {@const item = {
      orderId,
      productId: selected.productId,
      title: selected.titles.join(", "),
    }}
    <ReviewDetailsDrawer bind:open={creating} {item} initial={selected} />
    <AddReviewDrawer bind:open={adding} {item} initial={selected} />
  {/if}
{/if}
