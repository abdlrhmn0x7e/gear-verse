<script lang="ts">
  import LinkIcon from "~icons/lucide/link";
  import SaveIcon from "~icons/lucide/save";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import FormDrawer from "#lib/components/admin/form-drawer.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { ReviewDetails } from "#lib/schemas/entities/reviews.ts";
  import { trpc } from "#lib/trpc.ts";
  import ReviewDetailsForm from "./review-details-form.svelte";

  /**
   * What a review says about its order. With a `reviewId` it edits that review. Without one it creates a link: for an
   * order's item, or the whole order, when `item` is given, or for a chat order, where it asks for the product.
   */
  let {
    open = $bindable(false),
    reviewId,
    item,
    initial = { orderType: "IN_STOCK", confirmedOn: null, deliveredOn: null },
    onSaved,
  }: {
    open?: boolean;
    reviewId?: number;
    /** a null `productId` is the whole order */
    item?: { orderId: number; productId: number | null; title: string };
    initial?: ReviewDetails;
    onSaved?: (id: number) => void;
  } = $props();

  const formId = $props.id();
  const queryClient = useQueryClient();

  const save = createMutation(() => ({
    mutationFn: (input: { details: ReviewDetails; productId: number }) =>
      reviewId === undefined
        ? trpc.admin.reviews.mutations.createLink.mutate({
            ...input.details,
            productId: item ? item.productId : input.productId,
            orderId: item?.orderId ?? null,
          })
        : trpc.admin.reviews.mutations.editDetails.mutate({
            ...input.details,
            id: reviewId,
          }),
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      toast.success(
        reviewId === undefined ? "Review link created" : "Details saved",
      );
      open = false;
      onSaved?.(id);
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't save. Try again."),
  }));
</script>

<FormDrawer
  bind:open
  title={reviewId === undefined ? "New review link" : "Order details"}
  description={item?.title ??
    (reviewId === undefined
      ? "For an order taken over chat that isn't in the system."
      : undefined)}
  {formId}
  submitLabel={reviewId === undefined ? "Create link" : "Save"}
  submitIcon={reviewId === undefined ? LinkIcon : SaveIcon}
  submitting={save.isPending}
>
  <ReviewDetailsForm
    {formId}
    pickProduct={reviewId === undefined && !item}
    {initial}
    onSubmit={(details, productId) => save.mutate({ details, productId })}
  />
</FormDrawer>
