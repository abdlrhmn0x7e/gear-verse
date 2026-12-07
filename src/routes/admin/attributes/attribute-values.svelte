<script lang="ts">
  import IconFrameOff from "~icons/tabler/frame-off";
  import Trash2Icon from "~icons/lucide/trash-2";
  import {
    createMutation,
    createQuery,
    useQueryClient,
  } from "@tanstack/svelte-query";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import { trpc, type RouterOutput } from "#lib/trpc.ts";
  import { attributeValuesKey } from "./attributes.ts";

  type AttributeValue =
    RouterOutput["admin"]["attributeValues"]["queries"]["findAll"][number];

  let { attributeId }: { attributeId: number } = $props();

  const queryClient = useQueryClient();
  const values = createQuery(() => ({
    queryKey: attributeValuesKey(attributeId),
    queryFn: () =>
      trpc.admin.attributeValues.queries.findAll.query({ attributeId }),
  }));

  let deleting = $state<AttributeValue | null>(null);
  let confirmOpen = $state(false);
  const remove = createMutation(() => ({
    mutationFn: (id: number) =>
      trpc.admin.attributeValues.mutations.delete.mutate({ id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "attributeValues", "findAll"],
      });
      confirmOpen = false;
    },
  }));
</script>

{#if values.isPending}
  <div class="flex h-full min-h-58 items-center justify-center">
    <Spinner />
  </div>
{:else if !values.data || values.data.length === 0}
  <Empty.Root>
    <Empty.Header>
      <Empty.Media variant="icon"><IconFrameOff /></Empty.Media>
      <Empty.Title>No Values</Empty.Title>
      <Empty.Description>
        Add some values to get started dumbass
      </Empty.Description>
    </Empty.Header>
  </Empty.Root>
{:else}
  <ul class="min-h-58 space-y-1">
    {#each values.data as value (value.id)}
      <li
        class="flex items-center justify-between rounded-md border bg-background px-2 py-1"
      >
        <p class="text-sm font-medium text-muted-foreground">{value.value}</p>
        <Button
          variant="destructive-ghost"
          size="icon"
          disabled={remove.isPending}
          aria-label="Delete {value.value}"
          onclick={() => {
            deleting = value;
            confirmOpen = true;
          }}
        >
          <Trash2Icon />
        </Button>
      </li>
    {/each}
  </ul>
{/if}

<!-- legacy's DeleteDialog, for the entity "attribute value" -->
<ConfirmDialog
  bind:open={confirmOpen}
  title="Are you absolutely sure?"
  description="This action cannot be undone. This will permanently delete the attribute value and remove its data from our servers."
  confirmLabel="Continue"
  variant="default"
  pending={remove.isPending}
  onConfirm={() => deleting && remove.mutate(deleting.id)}
/>
