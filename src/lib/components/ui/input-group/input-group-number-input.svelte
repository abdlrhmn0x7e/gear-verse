<script lang="ts">
  import NumberInputStepper, {
    numberInputClassName,
  } from "#lib/components/ui/input/number-input-stepper.svelte";
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { HTMLInputAttributes } from "svelte/elements";
  import InputGroupInput from "./input-group-input.svelte";

  // The input group's number field: the group's borderless input with the hover stepper. Empty is `undefined`.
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

<div
  data-slot="input-control"
  class={cn("group relative w-full flex-1", className)}
>
  <InputGroupInput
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
