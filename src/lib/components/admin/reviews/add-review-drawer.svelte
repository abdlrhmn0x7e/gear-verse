<script lang="ts">
  import MessageSquarePlusIcon from "~icons/lucide/message-square-plus";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import type { ComponentProps } from "svelte";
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
   * the product.
   */
  let {
    open = $bindable(false),
    linkId = null,
    item,
    initial = { orderType: "IN_STOCK", confirmedOn: null, deliveredOn: null },
    onSaved,
  }: {
    open?: boolean;
    linkId?: number | null;
    item?: { orderId: number | null; productId: number; title: string };
    initial?: ReviewDetails;
    onSaved?: (id: number) => void;
  } = $props();

  const formId = $props.id();
  const queryClient = useQueryClient();
  let reading = $state(false);

  const add = createMutation(() => ({
    mutationFn: async ([review, productId, photos]: SubmitArguments) => {
      const uploads = await Promise.all(
        photos.map((photo) =>
          uploadFile(new File([photo], "review.jpg", { type: photo.type })),
        ),
      );
      return trpc.admin.reviews.mutations.add.mutate({
        ...review,
        linkId,
        productId: item?.productId ?? productId,
        orderId: item?.orderId ?? null,
        photos: uploads.map(({ url }) => url),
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
      if (!next) add.reset();
    }
  }
  title="Add a review"
  description={item?.title ??
    "One a customer sent you in a chat. If their order is in the system, add it from the order instead."}
  {formId}
  submitLabel="Add review"
  submitIcon={MessageSquarePlusIcon}
  submitting={add.isPending || reading}
  error={add.error
    ? add.error.message || "Couldn't save. Try again."
    : undefined}
>
  <AddReviewForm
    {formId}
    pickProduct={!item}
    {initial}
    bind:reading
    onSubmit={(...review) => add.mutate(review)}
  />
</FormDrawer>
