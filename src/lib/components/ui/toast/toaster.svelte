<script lang="ts">
  import {
    Toast,
    ToastAction,
    ToastClose,
    ToastDescription,
    ToastRegion,
    ToastTitle,
  } from "@ui-sdk/svelte/toast";
  import Alert02Icon from "~icons/hugeicons/alert-02";
  import Cancel01Icon from "~icons/hugeicons/cancel-01";
  import CheckmarkCircle02Icon from "~icons/hugeicons/checkmark-circle-02";
  import InformationCircleIcon from "~icons/hugeicons/information-circle";
  import Loading03Icon from "~icons/hugeicons/loading-03";
  import MultiplicationSignCircleIcon from "~icons/hugeicons/multiplication-sign-circle";
  import { buttonVariants } from "#lib/components/ui/button/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { m } from "#lib/paraglide/messages.js";

  const icons = {
    success: [CheckmarkCircle02Icon, "text-success-foreground"],
    info: [InformationCircleIcon, "text-muted-foreground"],
    warning: [Alert02Icon, "text-warning-foreground"],
    error: [MultiplicationSignCircleIcon, "text-destructive"],
    loading: [Loading03Icon, "text-muted-foreground animate-spin"],
  } as const;
</script>

<!-- The region sits in the top layer, so it stays over any open dialog or drawer and their overlays -->
<ToastRegion
  side="bottom"
  align="end"
  maxVisible={3}
  class={cn(
    "pointer-events-none fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] mx-auto w-auto max-w-sm outline-none sm:start-auto sm:right-[max(1.5rem,env(safe-area-inset-right))] sm:bottom-[max(1.5rem,env(safe-area-inset-bottom))] sm:mx-0 sm:w-full",
    // An admin save bar pins itself to the bottom of the page; toasts stack above it rather than over its buttons.
    "transition-[bottom] duration-200 ease-out [body:has([data-slot=save-bar])_&]:bottom-20 sm:[body:has([data-slot=save-bar])_&]:bottom-28",
    // Likewise the checkout's pinned Place order bar on phones.
    "max-lg:[body:has([data-slot=checkout-bar])_&]:bottom-24",
    // And the product page's buy bar while it is up.
    "max-lg:[body:has([data-slot=buy-bar][data-visible])_&]:bottom-[calc(4.5rem+max(0.75rem,env(safe-area-inset-bottom)))]",
  )}
>
  {#snippet children(toast)}
    {@const icon = toast.type === "default" ? undefined : icons[toast.type]}
    <Toast
      class={cn(
        "group/toast pointer-events-auto absolute end-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom rounded-3xl border bg-popover bg-clip-padding text-popover-foreground shadow-lg will-change-transform surface-floating outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        "[--gap:0.75rem] [--height:var(--toast-front-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset,0px)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-y,0px))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]",
        "h-(--height) [transform:translateX(var(--toast-swipe-x,0px))_translateY(calc(var(--toast-swipe-y,0px)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),opacity_500ms,height_150ms]",
        "after:absolute after:start-0 after:top-full after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        "data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-x,0px))_translateY(var(--offset-y))]",
        "data-starting-style:[transform:translateY(150%)]",
        "[&[data-ending-style]:not([data-swipe-direction])]:[transform:translateY(150%)]",
        "data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-y,0px)+150%))]",
        "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-x,0px)-150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-x,0px)+150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-y,0px)-150%))]",
      )}
    >
      <div
        data-slot="toast-content"
        class="flex h-full items-center gap-3 overflow-hidden py-3 ps-4 pe-3 opacity-0 transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-expanded/toast:opacity-100 group-data-front/toast:opacity-100"
      >
        {#if icon}
          {@const [Icon, color] = icon}
          <span
            data-slot="toast-icon"
            class="shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
          >
            <Icon stroke-width="2" class={color} />
          </span>
        {/if}
        <div class="flex min-w-0 flex-1 flex-col gap-0.5">
          <ToastTitle
            data-slot="toast-title"
            class="text-sm font-medium text-pretty"
          />
          <ToastDescription
            data-slot="toast-description"
            class="text-sm text-pretty text-muted-foreground"
          />
        </div>
        <ToastAction
          data-slot="toast-action"
          class={buttonVariants({
            variant: "outline",
            size: "sm",
            class: "shrink-0",
          })}
        />
        <ToastClose
          data-slot="toast-close"
          aria-label={m.common_close()}
          class={buttonVariants({
            variant: "ghost",
            size: "icon-sm",
            class:
              "relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:text-foreground",
          })}
        >
          <Cancel01Icon stroke-width="2" />
        </ToastClose>
      </div>
    </Toast>
  {/snippet}
</ToastRegion>
