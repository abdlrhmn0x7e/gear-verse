<script lang="ts">
  import SaveIcon from "~icons/lucide/save";
  import XIcon from "~icons/lucide/x";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { useSvelteFlow } from "@xyflow/svelte";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import AttributeForm, {
    type AttributeFormValues,
  } from "./attribute-form.svelte";
  import {
    attributeNodeId,
    attributesKey,
    type Attribute,
  } from "./attributes.ts";

  /** Renames an attribute or changes its type; one dialog serves every node. */
  let {
    attribute,
    open = $bindable(false),
  }: { attribute: Attribute | null; open?: boolean } = $props();

  const formId = $props.id();
  const queryClient = useQueryClient();
  const { updateNodeData } = useSvelteFlow();

  const update = createMutation(() => ({
    mutationFn: (input: AttributeFormValues & { id: number }) =>
      trpc.admin.attributes.mutations.update.mutate(input),
    onSuccess: (response, { id }) => {
      void queryClient.invalidateQueries({ queryKey: attributesKey });
      updateNodeData(attributeNodeId(id), response);
      open = false;
    },
    onError: () => toast.error("This attribute already exists"),
  }));
</script>

<Dialog.Root bind:open>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Edit Attribute</Dialog.Title>
    </Dialog.Header>

    <Dialog.Body>
      {#if open && attribute}
        {#key attribute.id}
          <AttributeForm
            {formId}
            defaultValues={attribute}
            onSubmit={(values) =>
              update.mutate({ id: attribute.id, ...values })}
          />
        {/key}
      {/if}
    </Dialog.Body>

    <Dialog.Footer>
      <Dialog.Close>
        {#snippet child({ props })}
          <Button {...props} variant="outline">
            <XIcon data-icon="inline-start" />
            Cancel
          </Button>
        {/snippet}
      </Dialog.Close>
      <Button type="submit" form={formId} disabled={update.isPending}>
        {#if update.isPending}
          <Spinner size="small" data-icon="inline-start" />
        {:else}
          <SaveIcon data-icon="inline-start" />
        {/if}
        Save
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
