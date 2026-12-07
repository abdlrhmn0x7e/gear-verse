<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";

  let {
    label,
    tooltip = true,
    pressed,
    children,
    ...rest
  }: {
    label: string;
    tooltip?: boolean;
    /** For a mark or a setting that is on or off; leave it out for an action. */
    pressed?: boolean;
    children: Snippet;
    [prop: string]: unknown;
  } = $props();

  const variant = $derived(pressed ? "default" : "ghost");
</script>

<!-- `rest` carries a menu trigger's props when the button opens a menu -->
{#if tooltip}
  <Tooltip.Root>
    <Tooltip.Trigger {...rest}>
      {#snippet child({ props })}
        <Button
          {variant}
          size="icon"
          aria-label={label}
          aria-pressed={pressed}
          {...props}
        >
          {@render children()}
        </Button>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content>{label}</Tooltip.Content>
  </Tooltip.Root>
{:else}
  <Button
    {variant}
    size="icon"
    aria-label={label}
    aria-pressed={pressed}
    {...rest}
  >
    {@render children()}
  </Button>
{/if}
