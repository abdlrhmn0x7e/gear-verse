<script lang="ts">
  import { Accordion as AccordionPrimitive } from "bits-ui";
  import { cn, type WithoutChild } from "#lib/utils/cn.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithoutChild<AccordionPrimitive.ContentProps> = $props();
</script>

<AccordionPrimitive.Content
  bind:ref
  data-slot="accordion-content"
  class="overflow-hidden text-base text-muted-foreground [--accordion-panel-height:var(--bits-accordion-content-height)] data-open:animate-accordion-down data-closed:animate-accordion-up"
  {...restProps}
>
  <div
    class={cn(
      "pt-0 pb-5 text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
      className,
    )}
  >
    {@render children?.()}
  </div>
</AccordionPrimitive.Content>
