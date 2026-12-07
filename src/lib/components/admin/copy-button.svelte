<script lang="ts">
  import { Clipboard } from "#lib/admin/clipboard.svelte.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import CopyIconSwap from "./copy-icon-swap.svelte";

  /** A small ghost icon button that copies `text`; `label` names it ("Copy phone number"). */
  let {
    text,
    label,
    success,
  }: { text: string; label: string; success: string } = $props();

  const clipboard = new Clipboard();
</script>

<Button
  variant="ghost"
  size="icon-xs"
  aria-label={label}
  title={label}
  onclick={() =>
    clipboard.copy(text, {
      success,
      error: "Couldn't copy. Select the text and copy it instead.",
    })}
>
  <CopyIconSwap copied={clipboard.copied} />
</Button>
