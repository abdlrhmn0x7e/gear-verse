<script lang="ts">
  import CheckIcon from "~icons/lucide/check";
  import { createMutation } from "@tanstack/svelte-query";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import Spinner from "./spinner.svelte";

  /** Marks the saved Arabic as checked against the English, without saving anything else. */
  let {
    target,
    id,
    onReviewed,
  }: {
    target: "products" | "categories";
    id: number;
    onReviewed: () => void;
  } = $props();

  const markReviewed = createMutation(() => ({
    mutationFn: (input: { id: number }) =>
      target === "products"
        ? trpc.admin.products.mutations.markArabicReviewed.mutate(input)
        : trpc.admin.categories.mutations.markArabicReviewed.mutate(input),
    onSuccess: onReviewed,
    onError: () => toast.error("Couldn't mark the Arabic as reviewed"),
  }));
</script>

<Button
  type="button"
  variant="outline"
  size="sm"
  disabled={markReviewed.isPending}
  onclick={() => markReviewed.mutate({ id })}
>
  {#if markReviewed.isPending}
    <Spinner data-icon="inline-start" />
  {:else}
    <CheckIcon data-icon="inline-start" />
  {/if}
  Mark as reviewed
</Button>
