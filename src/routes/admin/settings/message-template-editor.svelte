<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import type { Editor } from "@tiptap/core";
  import { onMount } from "svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import {
    orderMessagePlaceholders,
    orderMessageSampleValues,
    type OrderMessageVariant,
    renderOrderMessage,
  } from "#lib/order-message.ts";
  import { cn } from "#lib/utils/cn.ts";

  /**
   * A WhatsApp message with `{{placeholder}}` tokens, edited as text with the
   * tokens as chips, and a preview filled with sample values below it. Tiptap
   * loads after the page, so the settings page's first load stays light.
   */
  let {
    value,
    variant,
    onChange,
    label,
    invalid = false,
  }: {
    value: string;
    variant: OrderMessageVariant;
    onChange: (value: string) => void;
    label: string;
    invalid?: boolean;
  } = $props();

  let element = $state<HTMLElement>();
  let editor = $state.raw<Editor>();
  let helpers: typeof import("./template-editor.ts") | undefined;

  onMount(() => {
    let destroyed = false;
    void import("./template-editor.ts").then((module) => {
      if (destroyed || !element) return;
      helpers = module;
      editor = module.createTemplateEditor({
        element,
        value,
        label,
        onChange: (text) => onChange(text),
      });
    });
    return () => {
      destroyed = true;
      editor?.destroy();
    };
  });

  // a form reset (save or discard) replaces the text from outside
  $effect(() => {
    const text = value;
    if (editor && helpers && helpers.templateText(editor) !== text) {
      editor.commands.setContent(helpers.toDoc(text), { emitUpdate: false });
    }
  });
</script>

<div class="flex flex-col gap-3">
  <div
    aria-invalid={invalid}
    class={cn(
      "surface-control rounded-lg surface-field transition-[box-shadow,border-color] focus-within:ring-[3px] focus-within:ring-ring/50",
      invalid && "border-destructive",
      !editor && "hidden",
    )}
    bind:this={element}
  ></div>
  {#if !editor}
    <Skeleton class="h-56 w-full rounded-lg" />
  {/if}

  <div class="flex flex-wrap items-center gap-1.5">
    <span class="me-1 text-xs text-muted-foreground">Insert</span>
    {#each orderMessagePlaceholders as { key, label: placeholderLabel } (key)}
      <Button
        type="button"
        variant="outline"
        size="xs"
        disabled={!editor}
        onclick={() =>
          editor
            ?.chain()
            .focus()
            .insertContent({ type: "placeholder", attrs: { key } })
            .run()}
      >
        <PlusIcon />
        {placeholderLabel}
      </Button>
    {/each}
  </div>

  <div class="flex flex-col gap-1.5">
    <span class="text-xs text-muted-foreground">
      Preview with a sample order
    </span>
    <p
      dir="auto"
      class="rounded-lg bg-muted/60 px-3 py-2.5 text-sm/6 whitespace-pre-wrap"
    >
      {renderOrderMessage(value, orderMessageSampleValues(variant))}
    </p>
  </div>
</div>
