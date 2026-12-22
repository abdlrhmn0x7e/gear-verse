<script lang="ts">
  import LinkIcon from "~icons/lucide/link";
  import MessageSquareIcon from "~icons/lucide/message-square";
  import MessageSquarePlusIcon from "~icons/lucide/message-square-plus";
  import { createQuery } from "@tanstack/svelte-query";
  import { createTable, renderSnippet } from "@tanstack/svelte-table";
  import { format } from "date-fns";
  import { urlListState } from "#lib/admin/list-table.svelte.ts";
  import {
    orderTypeLabel,
    reviewsKey,
    reviewsQuery,
    reviewStatus,
    reviewStatuses,
    reviewStatusMap,
    reviewTitle,
    type ReviewRow,
  } from "#lib/admin/reviews.ts";
  import FilterPill from "#lib/components/admin/filter-pill.svelte";
  import ListGrid from "#lib/components/admin/list-grid.svelte";
  import ListStat from "#lib/components/admin/list-stat.svelte";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import AddReviewDrawer from "#lib/components/admin/reviews/add-review-drawer.svelte";
  import ReviewDetailsDrawer from "#lib/components/admin/reviews/review-details-drawer.svelte";
  import {
    dataGridFeatures,
    DataGridPagination,
    sortHeader,
    type DataGridColumn,
  } from "#lib/components/data-grid/index.ts";
  import StarRating from "#lib/components/reviews/star-rating.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { queryState } from "#lib/query-state.svelte.ts";
  import { trpc } from "#lib/trpc.ts";
  import ReviewDrawer from "./review-drawer.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const params = queryState(reviewsQuery);
  const reviews = createQuery(() => ({
    queryKey: reviewsKey,
    queryFn: () => trpc.admin.reviews.queries.findAll.query(),
    initialData: data.reviews,
  }));
  const rows = $derived(
    reviews.data.filter(
      (review) => !params.status || reviewStatus(review) === params.status,
    ),
  );
  let creating = $state(false);
  let adding = $state(false);
  const show = (id: number) => params.set({ reviewId: id, status: null });

  const columns: DataGridColumn<ReviewRow>[] = [
    {
      accessorKey: "rating",
      header: sortHeader("Review"),
      cell: ({ row }) => renderSnippet(reviewCell, row.original),
      sortUndefined: "last",
      meta: { headerTitle: "Review", headerClassName: "w-full" },
    },
    {
      id: "product",
      header: "Product",
      cell: ({ row }) => renderSnippet(productCell, row.original),
      enableSorting: false,
      meta: {
        headerTitle: "Product",
        headerClassName: "hidden md:table-cell",
        cellClassName: "hidden md:table-cell",
      },
    },
    {
      id: "order",
      header: "Order",
      cell: ({ row }) => renderSnippet(orderCell, row.original),
      enableSorting: false,
      meta: {
        headerTitle: "Order",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
      },
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => renderSnippet(statusCell, row.original),
      enableSorting: false,
    },
    {
      id: "createdAt",
      accessorFn: (review) => review.submittedAt ?? review.createdAt,
      header: sortHeader("Date"),
      cell: ({ row }) =>
        format(
          row.original.submittedAt ?? row.original.createdAt,
          "dd MMM, yyyy",
        ),
      meta: {
        headerTitle: "Date",
        headerClassName: "hidden sm:table-cell",
        cellClassName:
          "hidden text-muted-foreground tabular-nums sm:table-cell",
      },
    },
  ];

  const table = createTable({
    features: dataGridFeatures,
    columns,
    get data() {
      return rows;
    },
    getRowId: (row) => String(row.id),
    ...urlListState(params),
  });
</script>

{#snippet reviewCell(review: ReviewRow)}
  {#if review.rating}
    <div class="flex max-w-xs min-w-0 flex-col gap-1 2xl:max-w-md">
      <span class="flex items-center gap-2">
        <StarRating rating={review.rating} size="sm" />
        <bdi class="truncate font-medium">{review.name}</bdi>
      </span>
      <span dir="auto" class="truncate text-muted-foreground">
        {review.comment}
      </span>
    </div>
  {:else}
    <span class="text-muted-foreground">Not written yet</span>
  {/if}
{/snippet}

{#snippet productCell(review: ReviewRow)}
  <bdi class="block max-w-44 truncate 2xl:max-w-56">{reviewTitle(review)}</bdi>
  {#if review.products.length > 1}
    <bdi
      class="block max-w-44 truncate text-xs text-muted-foreground 2xl:max-w-56"
    >
      {review.products.map(({ title }) => title).join(", ")}
    </bdi>
  {/if}
{/snippet}

{#snippet orderCell(review: ReviewRow)}
  <div class="flex flex-col gap-0.5">
    <span>{review.orderId ? `#${review.orderId}` : "Chat order"}</span>
    <span class="text-xs text-muted-foreground">{orderTypeLabel(review)}</span>
  </div>
{/snippet}

{#snippet statusCell(review: ReviewRow)}
  {@const status = reviewStatusMap[reviewStatus(review)]}
  <div class="flex flex-wrap gap-1">
    <Badge variant={status.variant}>{status.label}</Badge>
    {#if review.featured}<Badge variant="brand">Featured</Badge>{/if}
  </div>
{/snippet}

<PageLayout title="Reviews" contentWidth="table">
  {#snippet actions()}
    <Button variant="outline" onclick={() => (adding = true)}>
      <MessageSquarePlusIcon data-icon="inline-start" />
      Add review
    </Button>
    <Button onclick={() => (creating = true)}>
      <LinkIcon data-icon="inline-start" />
      New link
    </Button>
  {/snippet}
  {#snippet toolbar()}
    <FilterPill
      label="Status"
      value={params.status}
      options={reviewStatuses.map((value) => ({
        value,
        label: reviewStatusMap[value].label,
      }))}
      onChange={(status) => params.set({ status, page: null })}
    />
  {/snippet}

  <ListGrid
    {table}
    isFetching={reviews.isFetching}
    onRowClick={(review) => params.set({ reviewId: review.id })}
    noun={["review", "reviews"]}
    empty={params.status
      ? {
          title: "No reviews with this status",
          description: "Choose another status to see the rest.",
          icon: MessageSquareIcon,
        }
      : {
          title: "No reviews yet",
          description:
            "Create a link from a delivered order, or here for a chat order, and send it to the customer. You can also add a review they already sent you.",
          icon: MessageSquareIcon,
        }}
  >
    {#snippet stats()}
      <ListStat
        value={reviews.data.filter(({ status }) => status === "PENDING").length}
        label="to approve"
      />
      <!-- the home page shows the newest 6, and hides the section without any -->
      <ListStat
        value={reviews.data.filter(({ featured }) => featured).length}
        label="featured (home page shows 6)"
      />
      <ListStat><DataGridPagination {table} /></ListStat>
    {/snippet}
  </ListGrid>

  <ReviewDetailsDrawer bind:open={creating} onSaved={show} />
  <AddReviewDrawer bind:open={adding} onSaved={show} />
  <ReviewDrawer
    review={reviews.data.find(({ id }) => id === params.reviewId)}
    onClose={() => params.set({ reviewId: null })}
  />
</PageLayout>
