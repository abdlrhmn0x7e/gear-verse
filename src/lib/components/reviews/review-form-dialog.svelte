<script lang="ts">
  import type { Component } from "svelte";
  import type { SVGAttributes } from "svelte/elements";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DrawerDialog from "#lib/components/ui/drawer-dialog/index.ts";
  import ReviewForm, { type ReviewFormValues } from "./review-form.svelte";

  /** The review form in a drawer on phones and a dialog above; AddReview and EditReview load it on first open. */
  let {
    open = $bindable(false),
    title,
    description,
    submitLabel,
    submitIcon: SubmitIcon,
    pending,
    id,
    defaultValues,
    onSubmit,
  }: {
    open?: boolean;
    title: string;
    description: string;
    submitLabel: string;
    submitIcon: Component<SVGAttributes<SVGSVGElement>>;
    pending: boolean;
    id?: number;
    defaultValues?: ReviewFormValues;
    onSubmit: (values: ReviewFormValues) => void;
  } = $props();
</script>

<DrawerDialog.Root bind:open>
  <DrawerDialog.Content>
    <DrawerDialog.Header>
      <DrawerDialog.Title>{title}</DrawerDialog.Title>
      <DrawerDialog.Description>{description}</DrawerDialog.Description>
    </DrawerDialog.Header>

    <DrawerDialog.Body>
      <ReviewForm {id} {defaultValues} {onSubmit} />
    </DrawerDialog.Body>

    <DrawerDialog.Footer>
      <Button
        type="submit"
        form={id ? `review-form-${id}` : "review-form"}
        disabled={pending}
      >
        {#if pending}
          <Spinner data-icon="inline-start" />
        {:else}
          <SubmitIcon data-icon="inline-start" />
        {/if}
        {submitLabel}
      </Button>
    </DrawerDialog.Footer>
  </DrawerDialog.Content>
</DrawerDialog.Root>
