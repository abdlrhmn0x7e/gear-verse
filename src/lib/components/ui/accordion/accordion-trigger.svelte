<script lang="ts">
  import { Accordion as AccordionPrimitive } from "bits-ui";
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import { cn, type WithoutChild } from "#lib/utils/cn.js";

  let {
    ref = $bindable(null),
    class: className,
    level = 3,
    children,
    ...restProps
  }: WithoutChild<AccordionPrimitive.TriggerProps> & {
    level?: AccordionPrimitive.HeaderProps["level"];
  } = $props();
</script>

<AccordionPrimitive.Header {level} class="flex">
  <AccordionPrimitive.Trigger
    data-slot="accordion-trigger"
    bind:ref
    class={cn(
      "group/accordion-trigger relative flex flex-1 items-center justify-between gap-6 rounded-md py-5 text-start text-base font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-50 **:data-[slot=accordion-trigger-icon]:ms-auto **:data-[slot=accordion-trigger-icon]:size-5 **:data-[slot=accordion-trigger-icon]:text-muted-foreground",
      className,
    )}
    {...restProps}
  >
    {@render children?.()}
    <ArrowDown01Icon
      stroke-width="1.5"
      data-slot="accordion-trigger-icon"
      class="pointer-events-none shrink-0 transition-[rotate] duration-200 ease-out group-aria-expanded/accordion-trigger:rotate-180"
    />
  </AccordionPrimitive.Trigger>
</AccordionPrimitive.Header>
