<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";

  /** A dashboard section: a flat card surface with a title, an optional link out, and its content. */
  let {
    title,
    titleContent,
    description,
    link,
    class: className,
    children,
  }: {
    title: string;
    /** Beside the title: a count and the like. */
    titleContent?: Snippet;
    description?: string;
    link?: { href: string; label: string };
    class?: string;
    children: Snippet;
  } = $props();
</script>

<section class={cn("flex min-w-0 flex-col rounded-xl bg-card", className)}>
  <header class="flex items-start justify-between gap-3 px-4 pt-3.5 pb-2">
    <div class="min-w-0">
      <div class="flex items-center gap-2">
        <h2 class="text-sm font-medium">{title}</h2>
        {@render titleContent?.()}
      </div>
      {#if description}
        <p class="mt-0.5 text-xs text-pretty text-muted-foreground">
          {description}
        </p>
      {/if}
    </div>
    {#if link}
      <Button
        variant="ghost"
        size="xs"
        class="-mr-1.5 shrink-0"
        href={link.href}
      >
        {link.label}
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
    {/if}
  </header>
  <div class="flex min-h-0 flex-1 flex-col px-4 pb-4">{@render children()}</div>
</section>
