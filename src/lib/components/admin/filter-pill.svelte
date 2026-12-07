<script lang="ts" generics="T extends string">
  import ChevronDownIcon from "~icons/lucide/chevron-down";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import type { Component } from "svelte";

  /**
   * A one-of filter as a segmented pill, "Label | Value ⌄": the label quiet, the value in full weight, and a menu of
   * the values with "Any" first to clear it.
   */
  let {
    label,
    value,
    options,
    onChange,
    anyLabel = "Any",
  }: {
    label: string;
    value: T | null;
    options: readonly { value: T; label: string; icon?: Component }[];
    onChange: (value: T | null) => void;
    anyLabel?: string;
  } = $props();

  // a radio value can't be null
  const ANY = "";
  const current = $derived(options.find((option) => option.value === value));
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger
    class="group/pill surface-control inline-flex h-[30px] shrink-0 items-stretch rounded-full text-xs whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
  >
    <span class="flex items-center px-[9px] text-muted-foreground">
      {label}
    </span>
    <span aria-hidden="true" class="w-px bg-foreground/8"></span>
    <span class="flex items-center gap-1.5 ps-[9px] pe-2 font-medium">
      {current?.label ?? anyLabel}
      <ChevronDownIcon
        class="size-3.5 text-muted-foreground group-data-[state=open]/pill:rotate-180"
      />
    </span>
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="start" class="min-w-44">
    <DropdownMenu.Group>
      <DropdownMenu.Label>{label}</DropdownMenu.Label>
      <DropdownMenu.RadioGroup
        value={value ?? ANY}
        onValueChange={(next) =>
          onChange(
            options.find((option) => option.value === next)?.value ?? null,
          )}
      >
        <DropdownMenu.RadioItem value={ANY}>{anyLabel}</DropdownMenu.RadioItem>
        {#each options as option (option.value)}
          <DropdownMenu.RadioItem value={option.value}>
            {#if option.icon}<option.icon />{/if}
            {option.label}
          </DropdownMenu.RadioItem>
        {/each}
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Group>
  </DropdownMenu.Content>
</DropdownMenu.Root>
