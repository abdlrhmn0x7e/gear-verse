<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui";
  import Cancel01Icon from "~icons/hugeicons/cancel-01";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { isToastInteraction } from "#lib/components/ui/toast/is-toast-interaction.ts";
  import { cn, type WithoutChildrenOrChild } from "#lib/utils/cn.ts";
  import { m } from "#lib/paraglide/messages.js";
  import DialogOverlay from "./dialog-overlay.svelte";
  import DialogPortal from "./dialog-portal.svelte";
  import type { ComponentProps, Snippet } from "svelte";

  let {
    ref = $bindable(null),
    class: className,
    portalProps,
    children,
    showCloseButton = true,
    onInteractOutside,
    ...restProps
  }: WithoutChildrenOrChild<DialogPrimitive.ContentProps> & {
    portalProps?: WithoutChildrenOrChild<ComponentProps<typeof DialogPortal>>;
    children: Snippet;
    showCloseButton?: boolean;
  } = $props();
</script>

<DialogPortal {...portalProps}>
  <DialogOverlay />
  <DialogPrimitive.Content
    bind:ref
    data-slot="dialog-content"
    class={cn(
      "surface-control fixed start-1/2 top-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-6 rounded-[28px] p-6 text-sm text-popover-foreground duration-100 surface-floating outline-none [--surface-shadow:var(--shadow-2xl)] sm:max-w-md rtl:translate-x-1/2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
      className,
    )}
    onInteractOutside={(event) => {
      // closing a toast that sits over the dialog shouldn't close the dialog
      if (isToastInteraction(event)) return event.preventDefault();
      onInteractOutside?.(event);
    }}
    {...restProps}
  >
    {@render children?.()}
    {#if showCloseButton}
      <DialogPrimitive.Close data-slot="dialog-close">
        {#snippet child({ props })}
          <Button
            variant="ghost"
            size="icon-sm"
            class="absolute end-4 top-4 bg-tile hover:bg-tile-hover"
            {...props}
          >
            <Cancel01Icon stroke-width="2" />
            <span class="sr-only">{m.common_close()}</span>
          </Button>
        {/snippet}
      </DialogPrimitive.Close>
    {/if}
  </DialogPrimitive.Content>
</DialogPortal>
