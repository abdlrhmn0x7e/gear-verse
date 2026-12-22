<script lang="ts">
  import XIcon from "~icons/lucide/x";
  import * as AlertDialog from "#lib/components/ui/alert-dialog/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { getDrawer } from "#lib/components/ui/drawer/context.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import type { Component, Snippet } from "svelte";
  import Spinner from "./spinner.svelte";

  /**
   * Asks before an action that can't be undone. It stays open while `pending`; the caller closes it on success. Inside
   * a drawer it is a drawer stacked over that one.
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

  const nested = !!getDrawer();
</script>

{#snippet confirmButton()}
  <Button {variant} disabled={pending || disabled} onclick={onConfirm}>
    {#if pending}
      <Spinner data-icon="inline-start" />
    {:else if ConfirmIcon}
      <ConfirmIcon data-icon="inline-start" />
    {/if}
    {confirmLabel}
  </Button>
{/snippet}

{#if nested}
  <Drawer.Root bind:open dismissible={!pending}>
    <Drawer.Content>
      <Drawer.Header>
        <Drawer.Title class="text-lg">{title}</Drawer.Title>
        <Drawer.Description>{description}</Drawer.Description>
      </Drawer.Header>
      {#if children}<Drawer.Body>{@render children()}</Drawer.Body>{/if}
      <Drawer.Footer class="flex-col-reverse sm:flex-row sm:justify-end">
        <Button
          variant="outline"
          disabled={pending}
          onclick={() => (open = false)}
        >
          <XIcon data-icon="inline-start" />
          {cancelLabel}
        </Button>
        {@render confirmButton()}
      </Drawer.Footer>
    </Drawer.Content>
  </Drawer.Root>
{:else}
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
        {@render confirmButton()}
      </AlertDialog.Footer>
    </AlertDialog.Content>
  </AlertDialog.Root>
{/if}
