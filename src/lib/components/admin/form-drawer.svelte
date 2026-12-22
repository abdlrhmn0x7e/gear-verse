<script lang="ts">
  import { MediaQuery } from "svelte/reactivity";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import type { Component, Snippet } from "svelte";
  import Spinner from "./spinner.svelte";

  /**
   * A form in a side sheet (a bottom sheet on a phone): icon and title, the form, and a footer button that submits it
   * by id while `submitting` shows a spinner. The form inside sets `id={formId}` and handles its own submit.
   */
  let {
    open = $bindable(false),
    icon: Icon,
    title,
    description,
    formId,
    submitLabel,
    submitIcon: SubmitIcon,
    submitting = false,
    error,
    trigger,
    children,
  }: {
    open?: boolean;
    icon?: Component;
    title: string;
    description?: string;
    formId: string;
    submitLabel: string;
    submitIcon?: Component;
    submitting?: boolean;
    /** Why the last submit failed, shown above the button. A toast would cover the button. */
    error?: string;
    /** A `Drawer.Trigger` that opens it; leave out for a drawer opened by state. */
    trigger?: Snippet;
    children: Snippet;
  } = $props();

  const mobile = new MediaQuery("max-width: 767px");
</script>

<Drawer.Root bind:open swipeDirection={mobile.current ? "down" : "right"}>
  {@render trigger?.()}
  <Drawer.Content>
    <Drawer.Header>
      <div class="flex items-center gap-2 [&_svg]:size-4">
        {#if Icon}<Icon />{/if}
        <Drawer.Title>{title}</Drawer.Title>
      </div>
      {#if description}<Drawer.Description>
          {description}
        </Drawer.Description>{/if}
    </Drawer.Header>
    <Drawer.Body>{@render children()}</Drawer.Body>
    <Drawer.Footer>
      {#if error}
        <p role="alert" class="text-sm text-destructive">{error}</p>
      {/if}
      <Button type="submit" form={formId} disabled={submitting}>
        {#if submitting}
          <Spinner data-icon="inline-start" />
        {:else if SubmitIcon}
          <SubmitIcon data-icon="inline-start" />
        {/if}
        {submitLabel}
      </Button>
    </Drawer.Footer>
  </Drawer.Content>
</Drawer.Root>
