<script lang="ts">
  import CopyIcon from "~icons/lucide/copy";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { m } from "#lib/paraglide/messages.js";

  /** Lets a buyer post the review they just wrote on Google too, without typing it again. */
  let { text, url }: { text: string; url: string } = $props();

  let status = $state("");

  // the link opens on the same press: a browser blocks a tab opened after waiting for the copy
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      status = m.products_reviews_form_googleCopied();
    } catch {
      status = m.products_reviews_form_googleCopyFailed();
    }
  }
</script>

<section class="space-y-5 rounded-3xl bg-card p-6 md:p-8">
  <p class="text-pretty">{m.products_reviews_form_googleIntro()}</p>
  <Button size="lg" href={url} target="_blank" rel="noopener" onclick={copy}>
    <CopyIcon data-icon="inline-start" />
    {m.products_reviews_form_googleCopy()}
  </Button>
  <p role="status" class="text-sm text-pretty empty:hidden">{status}</p>
  <!-- one tap selects all of it, for a browser that refuses the copy -->
  <blockquote
    dir="auto"
    class="border-s-2 ps-4 text-pretty wrap-anywhere whitespace-pre-line text-muted-foreground select-all"
  >
    {text}
  </blockquote>
</section>
