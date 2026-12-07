<script lang="ts">
  import NumberInputStepper, {
    numberInputClassName,
  } from "#lib/components/ui/input/number-input-stepper.svelte";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import type { HTMLInputAttributes } from "svelte/elements";

  /**
   * A money field in EGP. `value` starts as the stored number; once typed in or stepped it holds the input's text, as
   * the legacy form did, so validate it with `z.coerce.number()`. Empty is "".
   */
  let {
    value = $bindable(),
    step = 100,
    ...restProps
  }: Omit<HTMLInputAttributes, "type" | "value" | "step" | "files"> & {
    value?: number | string | null;
    step?: number;
  } = $props();

  const stepBy = (delta: number) => {
    const current = Number(value) || 0;
    value = String(current ? current + delta : delta > 0 ? delta : 0);
  };
</script>

<InputGroup.Root>
  <div data-slot="input-control" class="group relative w-full flex-1">
    <InputGroup.Input
      type="number"
      {step}
      value={value ?? ""}
      oninput={(event) => (value = event.currentTarget.value)}
      onfocus={(event) => event.currentTarget.select()}
      class={numberInputClassName}
      {...restProps}
    />
    <NumberInputStepper
      onIncrement={() => stepBy(step)}
      onDecrement={() => stepBy(-step)}
    />
  </div>
  <InputGroup.Addon>
    <p class="text-muted-foreground select-none">EGP</p>
  </InputGroup.Addon>
</InputGroup.Root>
