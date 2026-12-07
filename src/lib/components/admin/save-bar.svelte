<script lang="ts">
  import CheckIcon from "~icons/lucide/check";
  import Undo2Icon from "~icons/lucide/undo-2";
  import { cubicOut } from "svelte/easing";
  import { fly } from "svelte/transition";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import Spinner from "./spinner.svelte";

  /**
   * Pinned to the bottom of the page while a form has something to save. It submits the form named by `form`; leave
   * out `onDiscard` when there is nothing to go back to.
   */
  let {
    form,
    visible,
    saving,
    canSave = true,
    label = "Unsaved changes",
    saveLabel = "Save",
    onDiscard,
    class: className,
  }: {
    /** The id of the form the save button submits. */
    form: string;
    visible: boolean;
    saving: boolean;
    canSave?: boolean;
    label?: string;
    saveLabel?: string;
    onDiscard?: () => void;
    /** Where the bar sits, when not pinned to the bottom of a scrolling page. */
    class?: string;
  } = $props();
</script>

{#if visible}
  <!-- in a flex column taller than its content, mt-auto keeps the bar at the bottom of the page -->
  <div
    data-slot="save-bar"
    class={cn("sticky bottom-4 z-20 mt-auto flex justify-center", className)}
    transition:fly={{ y: 16, duration: 180, easing: cubicOut }}
  >
    <!-- the buttons would inherit the bar's elevation variable; they stay flat -->
    <div
      role="region"
      aria-label={label}
      class="surface-control flex w-full max-w-xl items-center gap-3 rounded-full py-2 pr-2 pl-5 surface-floating [--surface-shadow:var(--shadow-lg)] [&_[data-slot]]:[--surface-shadow:none]"
    >
      <p class="flex-1 text-sm font-medium">{label}</p>
      {#if onDiscard}
        <Button
          type="button"
          variant="outline"
          onclick={onDiscard}
          disabled={saving}
        >
          <Undo2Icon />
          Discard
        </Button>
      {/if}
      <Button type="submit" {form} disabled={saving || !canSave}>
        {#if saving}<Spinner />{:else}<CheckIcon />{/if}
        {saveLabel}
      </Button>
    </div>
  </div>
{/if}
