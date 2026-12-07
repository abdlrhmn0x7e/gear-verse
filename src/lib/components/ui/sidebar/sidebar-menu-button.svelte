<script lang="ts" module>
  import { tv, type VariantProps } from "tailwind-variants/lite";

  export const sidebarMenuButtonVariants = tv({
    base: "peer/menu-button group/menu-button flex w-full items-center gap-1.5 overflow-hidden rounded-lg px-2 py-1.5 text-start text-sm font-medium text-sidebar-foreground ring-sidebar-ring outline-hidden transition-[width,height,padding,color,background-color,box-shadow] duration-150 ease-out group-has-data-[sidebar=menu-action]/menu-item:pe-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:text-sidebar-accent-foreground focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:shadow-(--control-shadow) [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-foreground/80 [&>span:last-child]:truncate",
    variants: {
      variant: {
        default: "",
        outline:
          "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]",
      },
      size: {
        default: "h-[30px]",
        sm: "h-7 text-xs",
        lg: "h-12 group-data-[collapsible=icon]:p-0!",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  });

  export type SidebarMenuButtonVariant = VariantProps<
    typeof sidebarMenuButtonVariants
  >["variant"];
  export type SidebarMenuButtonSize = VariantProps<
    typeof sidebarMenuButtonVariants
  >["size"];
</script>

<script lang="ts">
  import { mergeProps } from "bits-ui";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from "svelte/elements";
  import { useSidebar } from "./context.svelte.ts";

  // An <a> when given an href, as every admin destination is; a <button> otherwise
  let {
    ref = $bindable(null),
    class: className,
    children,
    variant = "default",
    size = "default",
    isActive = false,
    tooltip,
    href,
    ...restProps
  }: WithElementRef<HTMLAnchorAttributes, HTMLElement> & {
    isActive?: boolean;
    variant?: SidebarMenuButtonVariant;
    size?: SidebarMenuButtonSize;
    /** Shown beside the button while the sidebar is folded to its icons. */
    tooltip?: string;
    children?: Snippet;
  } = $props();

  const sidebar = useSidebar();

  const buttonProps = $derived({
    class: cn(sidebarMenuButtonVariants({ variant, size }), className),
    "data-slot": "sidebar-menu-button",
    "data-sidebar": "menu-button",
    "data-size": size,
    "data-active": isActive || undefined,
    "aria-current": isActive && href ? ("page" as const) : undefined,
    ...restProps,
  });
</script>

{#snippet button(props: Record<string, unknown>)}
  {#if href}
    <a bind:this={ref} {href} {...mergeProps(buttonProps, props)}>
      {@render children?.()}
    </a>
  {:else}
    <button
      bind:this={ref}
      {...mergeProps(buttonProps, props) as HTMLButtonAttributes}
      type="button"
    >
      {@render children?.()}
    </button>
  {/if}
{/snippet}

{#if tooltip}
  <Tooltip.Root disabled={sidebar.state !== "collapsed" || sidebar.isMobile}>
    <Tooltip.Trigger>
      {#snippet child({ props })}
        {@render button(props)}
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content side="right" align="center">{tooltip}</Tooltip.Content>
  </Tooltip.Root>
{:else}
  {@render button({})}
{/if}
