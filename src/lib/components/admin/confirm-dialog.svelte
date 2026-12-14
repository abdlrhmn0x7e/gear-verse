<script lang="ts">
  import XIcon from "~icons/lucide/x";
  import * as AlertDialog from "#lib/components/ui/alert-dialog/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import type { Component, Snippet } from "svelte";
  import Spinner from "./spinner.svelte";

  /**
   * Asks before an action that can't be undone. It stays open while `pending`; the caller closes it on success.
   */
  let {
    open = $bindable(false),
    title,
    description,
    confirmLabel,
    cancelLabel = "Cancel",
    confirmIcon: ConfirmIcon,
    variant = "destructive",
    pending = false,
    disabled = false,
    onConfirm,
    children,
  }: {
    open?: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    cancelLabel?: string;
    confirmIcon?: Component;
    variant?: "destructive" | "default";
    pending?: boolean;
    /** Holds the confirm button back, when the action isn't allowed. */
    disabled?: boolean;
    onConfirm: () => void;
    /** More between the description and the buttons: a reason field, a list of what goes. */
    children?: Snippet;
  } = $props();
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>{title}</AlertDialog.Title>
      <AlertDialog.Description>{description}</AlertDialog.Description>
    </AlertDialog.Header>
    {@render children?.()}
    <AlertDialog.Footer>
      <AlertDialog.Cancel disabled={pending}>
        <XIcon data-icon="inline-start" />
        {cancelLabel}
      </AlertDialog.Cancel>
      <Button {variant} disabled={pending || disabled} onclick={onConfirm}>
        {#if pending}
          <Spinner data-icon="inline-start" />
        {:else if ConfirmIcon}
          <ConfirmIcon data-icon="inline-start" />
        {/if}
        {confirmLabel}
      </Button>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
