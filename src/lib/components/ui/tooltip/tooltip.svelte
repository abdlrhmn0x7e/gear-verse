<script lang="ts" generics="T = never">
  import { Tooltip as TooltipPrimitive } from "bits-ui";

  // Each tooltip brings its own provider, so the layout ships no tooltip code; the delay is 0 as in the legacy app
  let {
    open = $bindable(false),
    delayDuration = 0,
    ...restProps
  }: TooltipPrimitive.RootProps<T> = $props();
</script>

<TooltipPrimitive.Provider {delayDuration}>
  <TooltipPrimitive.Root bind:open {delayDuration} {...restProps} />
</TooltipPrimitive.Provider>
