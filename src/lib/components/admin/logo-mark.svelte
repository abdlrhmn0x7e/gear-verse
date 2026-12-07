<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";

  let { class: className }: { class?: string } = $props();
</script>

<!-- the wordmark's "G" alone: the same traced logo, masked and scaled so the letter fills the box -->
<span
  role="img"
  aria-label="Gear Verse"
  class={cn(
    "block aspect-[470/656] h-7 shrink-0 bg-current text-brand-logo [mask:url(/logo.svg)_0_0/425.5%_auto_no-repeat] forced-colors:bg-[CanvasText]",
    className,
  )}
></span>
