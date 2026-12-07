<script lang="ts">
  import SearchIcon from "~icons/lucide/search";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import { Kbd } from "#lib/components/ui/kbd/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";

  /** The list search box; "/" anywhere on the page focuses it. */
  let {
    value = $bindable(""),
    class: className,
    children,
    ...props
  }: Omit<HTMLInputAttributes, "value" | "type" | "files"> & {
    value?: string;
    /** After the "/" hint, at the end of the box. */
    children?: Snippet;
  } = $props();

  let input = $state<HTMLElement | null>(null);

  function focusOnSlash(event: KeyboardEvent) {
    if (event.key !== "/" || event.defaultPrevented) return;
    // typing a "/" into another field stays typing
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    input?.focus();
  }
</script>

<svelte:document onkeydown={focusOnSlash} />

<InputGroup.Root class={cn("h-9", className)}>
  <InputGroup.Input
    bind:ref={input}
    bind:value
    placeholder="Search..."
    autocomplete="off"
    autocapitalize="none"
    autocorrect="off"
    spellcheck="false"
    {...props}
  />
  <InputGroup.Addon><SearchIcon class="size-4" /></InputGroup.Addon>
  <InputGroup.Addon align="inline-end" class="gap-1">
    <Kbd class="text-sm text-muted-foreground">/</Kbd>
    {@render children?.()}
  </InputGroup.Addon>
</InputGroup.Root>
