<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import InfoIcon from "~icons/lucide/info";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";

  /**
   * One headline number: what it is (with its exact definition a hover away), the number, a line or two of context,
   * and where to act on it.
   */
  let {
    label,
    definition,
    value,
    aside,
    link,
    tone = "default",
    children,
  }: {
    label: string;
    definition: Snippet;
    value: string;
    /** Drawn beside the number: a sparkline. */
    aside?: Snippet;
    link: { href: string; label: string };
    /** "warning" tints the card amber when the number needs attention now. */
    tone?: "default" | "warning";
    children?: Snippet;
  } = $props();

  const warning = $derived(tone === "warning");
</script>

<section
  data-tone={tone}
  class={cn(
    "flex min-w-0 flex-col gap-2 rounded-xl bg-card p-4 pb-3",
    warning && "bg-warning/10 dark:bg-warning/15",
  )}
>
  <div class="-my-1 flex items-center gap-0.5">
    <h2
      class={cn(
        "text-sm text-muted-foreground",
        warning && "text-warning-foreground",
      )}
    >
      {label}
    </h2>
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="icon-xs"
            class="text-muted-foreground"
            aria-label={`How "${label}" is counted`}
          >
            <InfoIcon />
          </Button>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side="bottom" class="block max-w-72 py-2 text-pretty">
        {@render definition()}
      </Tooltip.Content>
    </Tooltip.Root>
  </div>

  <div class="flex items-end justify-between gap-3">
    <p
      data-kpi-value
      class={cn(
        "text-3xl font-medium tracking-tight tabular-nums",
        warning && "text-warning-foreground",
      )}
    >
      {value}
    </p>
    {@render aside?.()}
  </div>

  <div class="space-y-0.5 text-xs text-muted-foreground">
    {@render children?.()}
  </div>

  <Button
    variant="ghost"
    size="xs"
    class="mt-auto -ml-2 self-start"
    href={link.href}
  >
    {link.label}
    <ArrowRightIcon data-icon="inline-end" />
  </Button>
</section>
