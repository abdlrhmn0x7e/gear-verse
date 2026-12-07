<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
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
  import { attributeNode, attributesKey } from "./attributes.ts";

  let {
    class: className,
    attributesLength,
  }: { class?: string; attributesLength: number } = $props();

  const formId = $props.id();
  const queryClient = useQueryClient();
  const { addNodes, fitView } = useSvelteFlow();
  let open = $state(false);

  const create = createMutation(() => ({
    mutationFn: (input: AttributeFormValues) =>
      trpc.admin.attributes.mutations.create.mutate(input),
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: attributesKey });
      addNodes([attributeNode(response, attributesLength)]);
      void fitView();
      open = false;
    },
    onError: () => toast.error("This attribute already exists"),
  }));
</script>

<Dialog.Root bind:open>
  <Dialog.Trigger>
    {#snippet child({ props })}
      <Button
        {...props}
        variant="outline"
        size="lg"
        class={className}
        disabled={create.isPending}
      >
        <PlusIcon data-icon="inline-start" />
        Add Attribute
      </Button>
    {/snippet}
  </Dialog.Trigger>

  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Add New Attribute</Dialog.Title>
    </Dialog.Header>

    <Dialog.Body>
      <!-- a fresh form each time it opens, as legacy's dialog unmounted on close -->
      {#if open}
        <AttributeForm {formId} onSubmit={(values) => create.mutate(values)} />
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
      <Button type="submit" form={formId} disabled={create.isPending}>
        {#if create.isPending}
          <Spinner size="small" data-icon="inline-start" />
        {:else}
          <PlusIcon data-icon="inline-start" />
        {/if}
        Add
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
