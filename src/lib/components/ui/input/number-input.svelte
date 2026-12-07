<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { HTMLInputAttributes } from "svelte/elements";
  import Input from "./input.svelte";
  import NumberInputStepper, {
    numberInputClassName,
  } from "./number-input-stepper.svelte";

  // A number field with a hover stepper. Empty is `undefined`; the stepper counts from zero.
  let {
    ref = $bindable(null),
    value = $bindable(),
    step = 1,
    class: className,
    onfocus,
    ...restProps
  }: WithElementRef<Omit<HTMLInputAttributes, "type" | "value" | "step" | "files">> & {
    value?: number | null;
    step?: number;
  } = $props();
</script>

<div data-slot="input-control" class={cn("group relative w-full", className)}>
  <Input
    bind:ref
    bind:value
    type="number"
    {step}
    class={numberInputClassName}
    onfocus={(event) => {
      event.currentTarget.select();
      onfocus?.(event);
    }}
    {...restProps}
  />
  <NumberInputStepper
    onIncrement={() => (value = value ? value + step : step)}
    onDecrement={() => (value = value ? value - step : 0)}
  />
</div>
