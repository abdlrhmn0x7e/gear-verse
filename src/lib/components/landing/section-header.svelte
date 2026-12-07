<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "#lib/utils/cn.ts";

  let {
    id,
    title,
    description,
    action,
    class: className,
  }: {
    id?: string;
    title: string;
    description?: string;
    action?: Snippet;
    class?: string;
  } = $props();
</script>

<div
  class={cn(
    "flex flex-col gap-6 md:flex-row md:items-end md:justify-between",
    className,
  )}
>
  <div class="max-w-2xl space-y-3">
    <h2 {id} class="text-headline-sm text-balance md:text-headline">
      {title}
    </h2>
    {#if description}
      <p class="text-body-lg text-pretty text-muted-foreground">
        {description}
      </p>
    {/if}
  </div>
  {@render action?.()}
</div>
