<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "#lib/utils/cn.ts";
  import { formatWhatsAppNumber, whatsAppLink } from "#lib/whatsapp.ts";

  let {
    number,
    message,
    class: className,
    children,
  }: {
    /** E.164, from the store settings */
    number: string;
    /** typed into the chat for the customer to send */
    message?: string;
    class?: string;
    /** shown before the number inside the link, e.g. an icon */
    children?: Snippet;
  } = $props();

  const formatted = $derived(formatWhatsAppNumber(number));
</script>

<!-- the store's WhatsApp number written out, opening the chat when tapped -->
<a
  href={whatsAppLink(number, message)}
  target="_blank"
  rel="noopener"
  aria-label="WhatsApp {formatted}"
  class={cn(
    "rounded-sm whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
    className,
  )}
>
  {@render children?.()}
  <span dir="ltr">{formatted}</span>
</a>
