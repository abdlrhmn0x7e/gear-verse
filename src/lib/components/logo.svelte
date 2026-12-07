<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";

  let { class: className }: { class?: string } = $props();
</script>

<!-- the traced wordmark, painted with the current text colour (the brand logo colour by default) so one asset serves both themes -->
<span
  role="img"
  aria-label="Gear Verse"
  class={cn(
    "block aspect-[5783/3525] h-11 shrink-0 bg-current text-brand-logo [mask:url(/logo.svg)_center/contain_no-repeat] forced-colors:bg-[CanvasText]",
    className,
  )}
></span>
