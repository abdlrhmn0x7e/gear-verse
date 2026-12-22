<script lang="ts">
  import CheckIcon from "~icons/lucide/check";
  import MessageSquarePlusIcon from "~icons/lucide/message-square-plus";
  import PencilIcon from "~icons/lucide/pencil";
  import ReplyIcon from "~icons/lucide/reply";
  import StarIcon from "~icons/lucide/star";
  import StarOffIcon from "~icons/lucide/star-off";
  import XIcon from "~icons/lucide/x";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { format, parseISO } from "date-fns";
  import { MediaQuery } from "svelte/reactivity";
  import { formatGovernorate } from "#lib/admin/orders/format.ts";
  import {
    orderTypeLabel,
    reviewStatus,
    reviewStatusMap,
    reviewTitle,
    type ReviewRow,
  } from "#lib/admin/reviews.ts";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import AddReviewDrawer from "#lib/components/admin/reviews/add-review-drawer.svelte";
  import ReviewDetailsDrawer from "#lib/components/admin/reviews/review-details-drawer.svelte";
  import ReviewLinks from "#lib/components/admin/reviews/review-links.svelte";
  import Heading from "#lib/components/heading.svelte";
  import StarRating from "#lib/components/reviews/star-rating.svelte";
  import StoreImage from "#lib/components/store-image.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import * as RadioGroup from "#lib/components/ui/radio-group/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { ModerateReviewInput } from "#lib/schemas/entities/reviews.ts";
  import { trpc } from "#lib/trpc.ts";

  /** One review, or its link while it waits to be used. Open while `review` is set. */
  let {
    review,
    onClose,
  }: { review: ReviewRow | undefined; onClose: () => void } = $props();

  const mobile = new MediaQuery("max-width: 767px");
  // held while the drawer closes, so it doesn't blank out under the animation
  let shown = $state.raw<ReviewRow>();
  let reply = $state("");
  $effect.pre(() => {
    if (!review) return;
    // a refetch of the same review keeps a reply being typed
    if (review.id !== shown?.id) reply = review.reply ?? "";
    shown = review;
  });

  let adding = $state(false);
  let editing = $state(false);
  let editingDetails = $state(false);
  let rejecting = $state(false);
  let reason = $state("OTHER");

  const queryClient = useQueryClient();
  const moderate = createMutation(() => ({
    mutationFn: (input: ModerateReviewInput) =>
      trpc.admin.reviews.mutations.moderate.mutate(input),
    onSuccess: async (_, { action }) => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      rejecting = false;
      // the badges show the rest, and a toast would cover the button for the next step
      if (action === "reply") toast.success("Reply saved");
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't save. Try again."),
  }));

  const day = (date: string | null) =>
    date ? format(parseISO(date), "dd MMM yyyy") : "Not set";
</script>

{#snippet detail(label: string, value: string)}
  <div class="grid grid-cols-2 gap-2">
    <dt>{label}</dt>
    <dd class="text-muted-foreground">{value}</dd>
  </div>
{/snippet}

<Drawer.Root
  bind:open={() => !!review, (next) => !next && onClose()}
  swipeDirection={mobile.current ? "down" : "right"}
>
  <Drawer.Content class="[--drawer-width:32rem]">
    {#if shown}
      {@const current = shown}
      {@const status = reviewStatus(current)}
      {@const titles = current.products.map(({ title }) => title)}
      <Drawer.Header>
        <Drawer.Title><bdi>{reviewTitle(current)}</bdi></Drawer.Title>
        <Drawer.Description
          aria-live="polite"
          class="flex flex-wrap items-center gap-2"
        >
          <Badge variant={reviewStatusMap[status].variant}>
            {reviewStatusMap[status].label}
          </Badge>
          {#if current.featured}<Badge variant="brand">Featured</Badge>{/if}
          {#if current.rejection}
            <span>Rejected as {current.rejection.toLowerCase()}</span>
          {/if}
        </Drawer.Description>
      </Drawer.Header>

      <Drawer.Body class="space-y-8">
        {#if status === "INVITED"}
          <section class="space-y-3">
            <p class="text-sm text-pretty text-muted-foreground">
              Send the link about 3 days after delivery. It works once, until {format(
                current.expiresAt,
                "dd MMM yyyy",
              )}.
            </p>
            <ReviewLinks
              links={[
                { token: current.token, title: reviewTitle(current), titles },
              ]}
            />
          </section>
        {:else if status === "EXPIRED"}
          <p class="text-sm text-pretty text-muted-foreground">
            The link expired on {format(current.expiresAt, "dd MMM yyyy")} without
            a review.
            {current.orderId
              ? "Open the order to replace it."
              : "Create a new one to ask again."}
          </p>
        {:else}
          {@const original = current.original}
          <section class="space-y-3">
            <div class="flex min-h-8 items-center justify-between gap-2">
              <StarRating rating={current.rating ?? 0} />
              <Button
                variant="ghost"
                size="sm"
                onclick={() => (editing = true)}
              >
                <PencilIcon data-icon="inline-start" />
                Edit
              </Button>
            </div>
            <p dir="auto" class="wrap-anywhere whitespace-pre-line">
              {current.comment}
            </p>
            {#if current.photos.length > 0}
              <ul class="flex flex-wrap gap-2">
                {#each current.photos as photo, index (photo)}
                  <li class="size-28 overflow-hidden rounded-xl">
                    <a href={photo} target="_blank" rel="noopener">
                      <StoreImage
                        src={photo}
                        alt={`Photo ${index + 1}`}
                        width={112}
                        height={112}
                        layout="fixed"
                      />
                    </a>
                  </li>
                {/each}
              </ul>
            {/if}
            <p class="text-sm text-muted-foreground">
              <bdi class="font-medium text-foreground">{current.name}</bdi>
              {#if current.governorate}
                · {formatGovernorate(current.governorate)}
              {/if}
              {#if current.submittedAt}
                · {format(current.submittedAt, "dd MMM yyyy")}
              {/if}
            </p>
            {#if original && (original.rating !== current.rating || original.comment !== current.comment || original.name !== current.name)}
              <details class="text-sm">
                <summary
                  class="w-fit cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  Before your edits
                </summary>
                <div class="mt-3 space-y-2 border-s-2 ps-4">
                  <StarRating rating={original.rating} size="sm" />
                  <p dir="auto" class="wrap-anywhere whitespace-pre-line">
                    {original.comment}
                  </p>
                  <p class="text-muted-foreground">
                    <bdi>{original.name}</bdi>
                  </p>
                </div>
              </details>
            {/if}
          </section>

          <section class="space-y-3">
            <Label for="review-reply">Your reply</Label>
            <Textarea
              id="review-reply"
              dir="auto"
              maxlength={1000}
              placeholder="Shown under the review on the store"
              bind:value={reply}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={moderate.isPending ||
                reply.trim() === (current.reply ?? "")}
              onclick={() =>
                moderate.mutate({ id: current.id, action: "reply", reply })}
            >
              <ReplyIcon data-icon="inline-start" />
              Save reply
            </Button>
          </section>
        {/if}

        <section class="space-y-3 text-sm">
          <div class="flex min-h-8 items-center justify-between gap-2">
            <Heading level={4}>Order</Heading>
            {#if current.status === "INVITED"}
              <Button
                variant="ghost"
                size="sm"
                onclick={() => (editingDetails = true)}
              >
                <PencilIcon data-icon="inline-start" />
                Edit
              </Button>
            {/if}
          </div>
          <dl class="space-y-3">
            <div class="grid grid-cols-2 gap-2">
              <dt>Order</dt>
              <dd class="text-muted-foreground">
                {#if current.orderId}
                  <a
                    href="/admin/orders?orderId={current.orderId}"
                    class="text-foreground underline-offset-4 hover:underline"
                  >
                    #{current.orderId}
                  </a>
                {:else}
                  Chat order
                {/if}
              </dd>
            </div>
            {#if titles.length > 1}
              <div class="grid grid-cols-2 gap-2">
                <dt>Items</dt>
                <dd class="text-muted-foreground">
                  <ul class="space-y-1">
                    {#each titles as title, index (index)}
                      <li><bdi>{title}</bdi></li>
                    {/each}
                  </ul>
                </dd>
              </div>
            {/if}
            {@render detail("Shown as", orderTypeLabel(current))}
            {@render detail("Confirmed on", day(current.confirmedOn))}
            {@render detail("Delivered on", day(current.deliveredOn))}
          </dl>
        </section>
      </Drawer.Body>

      {#if status === "INVITED" || status === "EXPIRED"}
        <Drawer.Footer>
          <p class="text-sm text-pretty text-muted-foreground">
            Did they send you the review in the chat? Add it here and the link
            closes.
          </p>
          <Button variant="outline" onclick={() => (adding = true)}>
            <MessageSquarePlusIcon data-icon="inline-start" />
            Add their review
          </Button>
        </Drawer.Footer>
      {:else}
        <Drawer.Footer class="flex-row flex-wrap justify-end gap-2">
          {#if status !== "REJECTED"}
            <Button
              variant="destructive-outline"
              disabled={moderate.isPending}
              onclick={() => (rejecting = true)}
            >
              <XIcon data-icon="inline-start" />
              Reject
            </Button>
          {/if}
          {#if status === "APPROVED"}
            <Button
              variant="outline"
              disabled={moderate.isPending}
              onclick={() =>
                moderate.mutate({
                  id: current.id,
                  action: "feature",
                  featured: !current.featured,
                })}
            >
              {#if current.featured}
                <StarOffIcon data-icon="inline-start" />
                Stop featuring
              {:else}
                <StarIcon data-icon="inline-start" />
                Feature on the home page
              {/if}
            </Button>
          {:else}
            <Button
              disabled={moderate.isPending}
              onclick={() =>
                moderate.mutate({ id: current.id, action: "approve" })}
            >
              <CheckIcon data-icon="inline-start" />
              Approve
            </Button>
          {/if}
        </Drawer.Footer>
      {/if}

      <AddReviewDrawer
        bind:open={adding}
        linkId={current.id}
        item={{
          orderId: current.orderId,
          productId: null,
          title: titles.join(", "),
        }}
        initial={current}
      />
      <AddReviewDrawer bind:open={editing} review={current} />
      <ReviewDetailsDrawer
        bind:open={editingDetails}
        reviewId={current.id}
        initial={current}
      />
      <ConfirmDialog
        bind:open={rejecting}
        title="Reject this review?"
        description="It won't show on the store. You can still approve it later."
        confirmLabel="Reject"
        confirmIcon={XIcon}
        pending={moderate.isPending}
        onConfirm={() =>
          moderate.mutate({
            id: current.id,
            action: "reject",
            reason: reason === "SPAM" || reason === "ABUSE" ? reason : null,
          })}
      >
        <RadioGroup.Root
          bind:value={reason}
          aria-label="Reason"
          class="flex flex-wrap gap-6 py-1"
        >
          <Label class="font-normal">
            <RadioGroup.Item value="SPAM" />
            Spam
          </Label>
          <Label class="font-normal">
            <RadioGroup.Item value="ABUSE" />
            Abuse
          </Label>
          <Label class="font-normal">
            <RadioGroup.Item value="OTHER" />
            Other
          </Label>
        </RadioGroup.Root>
      </ConfirmDialog>
    {/if}
  </Drawer.Content>
</Drawer.Root>
