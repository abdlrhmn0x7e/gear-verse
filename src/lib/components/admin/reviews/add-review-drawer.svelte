<script lang="ts">
  import MessageSquarePlusIcon from "~icons/lucide/message-square-plus";
  import SaveIcon from "~icons/lucide/save";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import type { ComponentProps } from "svelte";
  import { reviewTitle, toDay, type ReviewRow } from "#lib/admin/reviews.ts";
  import FormDrawer from "#lib/components/admin/form-drawer.svelte";
  import { uploadFile } from "#lib/components/admin/media/upload.ts";
  import type { ReviewDetails } from "#lib/schemas/entities/reviews.ts";
  import { trpc } from "#lib/trpc.ts";
  import AddReviewForm from "./add-review-form.svelte";

  type SubmitArguments = Parameters<
    ComponentProps<typeof AddReviewForm>["onSubmit"]
  >;

  /**
   * Types in a review the customer sent some other way, such as on WhatsApp. It shows on the store at once. Give it the
   * order's `item`, with the unused link the review answers as `linkId`, or neither for a chat order, where it asks for
   * the product. With a `review` it edits everything that one says.
   */
  let {
    open = $bindable(false),
    review,
    linkId = null,
    item,
    initial = { orderType: "IN_STOCK", confirmedOn: null, deliveredOn: null },
    onSaved,
  }: {
    open?: boolean;
    review?: ReviewRow;
    linkId?: number | null;
    /** a null `productId` is the whole order */
    item?: { orderId: number | null; productId: number | null; title: string };
    initial?: ReviewDetails;
    onSaved?: (id: number) => void;
  } = $props();

  const formId = $props.id();
  const queryClient = useQueryClient();
  let reading = $state(false);

  const save = createMutation(() => ({
    mutationFn: async ([typed, productId, picked]: SubmitArguments) => {
      const photos = await Promise.all(
        picked.map(async ({ blob, url }) =>
          blob
            ? (
                await uploadFile(
                  new File([blob], "review.jpg", { type: blob.type }),
                )
              ).url
            : url,
        ),
      );
      if (review) {
        return trpc.admin.reviews.mutations.edit.mutate({
          ...typed,
          id: review.id,
          photos,
          // the same day keeps its time, and so its place in the list
          sentOn:
            review.submittedAt && toDay(review.submittedAt) === typed.sentOn
              ? undefined
              : typed.sentOn,
        });
      }
      return trpc.admin.reviews.mutations.add.mutate({
        ...typed,
        linkId,
        productId: item ? item.productId : productId,
        orderId: item?.orderId ?? null,
        photos,
        consent: true,
      });
    },
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      open = false;
      onSaved?.(id);
    },
  }));
</script>

<FormDrawer
  bind:open={
    () => open,
    (next) => {
      open = next;
      // the form starts empty next time, so its error goes too
      if (!next) save.reset();
    }
  }
  title={review ? "Edit review" : "Add a review"}
  description={review
    ? reviewTitle(review)
    : (item?.title ??
      "One a customer sent you in a chat. If their order is in the system, add it from the order instead.")}
  {formId}
  submitLabel={review ? "Save" : "Add review"}
  submitIcon={review ? SaveIcon : MessageSquarePlusIcon}
  submitting={save.isPending || reading}
  error={save.error
    ? save.error.message || "Couldn't save. Try again."
    : undefined}
>
  <AddReviewForm
    {formId}
    pickProduct={!item && !review}
    initial={review ?? initial}
    {review}
    bind:reading
    onSubmit={(...submitted) => save.mutate(submitted)}
  />
</FormDrawer>
