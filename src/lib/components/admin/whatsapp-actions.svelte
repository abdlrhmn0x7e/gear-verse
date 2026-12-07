<script lang="ts">
  import BrandWhatsappIcon from "~icons/tabler/brand-whatsapp";
  import { Clipboard } from "#lib/admin/clipboard.svelte.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import CopyIconSwap from "./copy-icon-swap.svelte";

  /**
   * Opens a WhatsApp chat with the order's confirmation typed in, and copies the message for when the link won't do.
   * The icon sizes drop the labels, for table rows and toolbars.
   */
  let {
    confirmation,
    size = "sm",
  }: {
    confirmation: { message: string; whatsApp: string | null };
    size?: "sm" | "icon" | "icon-sm";
  } = $props();

  const clipboard = new Clipboard();
  const compact = $derived(size !== "sm");
</script>

{#if confirmation.whatsApp}
  <Button
    variant="outline"
    {size}
    href={confirmation.whatsApp}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={compact ? "Send on WhatsApp" : undefined}
    title={compact ? "Send on WhatsApp" : undefined}
    onclick={(event: MouseEvent) => event.stopPropagation()}
  >
    <BrandWhatsappIcon data-icon="inline-start" />
    {#if !compact}WhatsApp{/if}
  </Button>
{/if}
<Button
  variant="outline"
  {size}
  aria-label={compact ? "Copy WhatsApp message" : undefined}
  title={compact ? "Copy WhatsApp message" : undefined}
  onclick={(event: MouseEvent) => {
    event.stopPropagation();
    void clipboard.copy(confirmation.message, {
      success: "Message copied",
      error: "Couldn't copy the message. Try again.",
    });
  }}
>
  <CopyIconSwap copied={clipboard.copied} />
  {#if !compact}Copy message{/if}
</Button>
