<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    errors,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    children?: Snippet;
    errors?: Array<{ message?: string } | undefined>;
  } = $props();

  // one line per distinct message, as a form library can report the same message for several rules
  const messages = $derived([
    ...new Set(errors?.map((error) => error?.message).filter(Boolean)),
  ] as string[]);
</script>

{#if children || messages.length}
  <div
    bind:this={ref}
    role="alert"
    data-slot="field-error"
    class={cn("text-sm font-normal text-destructive", className)}
    {...restProps}
  >
    {#if children}
      {@render children()}
    {:else if messages.length === 1}
      {messages[0]}
    {:else}
      <ul class="ms-4 flex list-disc flex-col gap-1">
        {#each messages as message (message)}
          <li>{message}</li>
        {/each}
      </ul>
    {/if}
  </div>
{/if}
