<script lang="ts">
  import type { Snippet } from "svelte";
  import { Label } from "#lib/components/ui/label/index.ts";
  import { cn } from "#lib/utils/cn.ts";

  /** A label, its control, an optional description and the field's error, wired up for assistive tech. */
  let {
    id,
    label,
    error,
    description,
    class: className,
    children,
  }: {
    /** the control's id; the description and error take it as a prefix */
    id: string;
    label: string;
    error?: string;
    description?: string;
    class?: string;
    children: Snippet<
      [{ id: string; "aria-invalid": boolean; "aria-describedby"?: string }]
    >;
  } = $props();

  const describedBy = $derived(
    [description && `${id}-description`, error && `${id}-message`]
      .filter(Boolean)
      .join(" ") || undefined,
  );
</script>

<div data-slot="form-item" class={cn("grid gap-2", className)}>
  <Label
    for={id}
    data-slot="form-label"
    data-error={!!error}
    class="data-[error=true]:text-destructive"
  >
    {label}
  </Label>
  {@render children({
    id,
    "aria-invalid": !!error,
    "aria-describedby": describedBy,
  })}
  {#if description}
    <p
      id="{id}-description"
      data-slot="form-description"
      class="text-sm text-muted-foreground"
    >
      {description}
    </p>
  {/if}
  {#if error}
    <p id="{id}-message" data-slot="form-message" class="text-sm text-destructive">
      {error}
    </p>
  {/if}
</div>
