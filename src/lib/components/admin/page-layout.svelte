<script lang="ts" module>
  /**
   * How the content sits in the page. "reading" is a centered column, for records and forms; "full" spends the whole
   * width; "fill" also pins the page to the viewport height (canvases, boards); "table" hands the whole region to a
   * list, edge to edge, which scrolls itself (`ListGrid`).
   */
  export type PageContentWidth = "reading" | "full" | "fill" | "table";
</script>

<script lang="ts">
  import ArrowRight01Icon from "~icons/hugeicons/arrow-right-01";
  import * as Sidebar from "#lib/components/ui/sidebar/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";
  import AccountMenu from "./account-menu.svelte";
  import ThemeToggle from "./theme-toggle.svelte";

  let {
    title,
    titleContent,
    description,
    parent,
    actions,
    toolbar,
    headerContent,
    contentWidth = "reading",
    contentClass,
    children,
  }: {
    title: string;
    /** On the title line: a status pill and the like. */
    titleContent?: Snippet;
    /** A line above the content. Lists leave it out: their columns say enough. */
    description?: string;
    /** The page one level up, shown before the title. */
    parent?: { title: string; href: string };
    /** Page buttons: at the end of the toolbar row when there is one, in the header otherwise. */
    actions?: Snippet;
    /** The row under the header for the page's search and filters. */
    toolbar?: Snippet;
    /** In the header, before the account pill. */
    headerContent?: Snippet;
    contentWidth?: PageContentWidth;
    contentClass?: string;
    children: Snippet;
  } = $props();

  const widthClasses: Record<PageContentWidth, string> = {
    table: "",
    reading: "mx-auto w-full max-w-7xl px-4 py-6 md:px-8",
    full: "w-full px-4 py-6",
    fill: "min-h-0 px-4 py-6",
  };

  const table = $derived(contentWidth === "table");

  // sticky parts pin at --page-sticky-top and grow to --page-sticky-height, which follows the scroller's height
  function measureHeight(scroller: HTMLElement) {
    const observer = new ResizeObserver(() =>
      scroller.style.setProperty("--page-height", `${scroller.clientHeight}px`),
    );
    observer.observe(scroller);
    return () => observer.disconnect();
  }
</script>

<svelte:head>
  <title
    >{parent ? `${title} · ${parent.title}` : title} · Gear Verse admin</title
  >
</svelte:head>

<div class="flex min-h-0 flex-1 flex-col">
  <!-- the sidebar header's height and hairline, so the line under the chrome runs unbroken across the window -->
  <header class="flex h-[58px] shrink-0 items-center gap-2 border-b px-4">
    <Sidebar.Trigger class="-ms-2 size-[30px] shrink-0 rounded-full" />
    <div class="flex min-w-0 flex-1 items-center gap-2">
      {#if parent}
        <nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-1.5">
          <a
            href={parent.href}
            class="max-w-56 truncate text-base font-medium text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground max-sm:hidden"
          >
            {parent.title}
          </a>
          <ArrowRight01Icon
            stroke-width="2"
            class="size-3.5 shrink-0 text-muted-foreground max-sm:hidden"
          />
        </nav>
      {/if}
      <h1 class="truncate text-base font-medium">{title}</h1>
      {@render titleContent?.()}
    </div>
    <div class="flex admin-controls shrink-0 items-center gap-2">
      {@render headerContent?.()}
      {#if !toolbar}{@render actions?.()}{/if}
      <ThemeToggle />
      <AccountMenu />
    </div>
  </header>

  {#if toolbar}
    <!-- one row is as tall as the sidebar's first group, so the line under it meets the sidebar's first separator -->
    <div
      class="flex admin-controls min-h-[54px] shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-2"
    >
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {@render toolbar()}
      </div>
      {#if actions}
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          {@render actions()}
        </div>
      {/if}
    </div>
  {/if}

  {#if table}
    <div
      {@attach measureHeight}
      class={cn(
        "relative flex min-h-0 flex-1 flex-col",
        // right under the header, a list's header row would draw a second line
        !toolbar && "[&_thead_th]:border-t-0",
        contentClass,
      )}
    >
      {@render children()}
    </div>
  {:else}
    <div
      {@attach measureHeight}
      class={cn(
        "flex min-h-0 flex-1 [scrollbar-gutter:stable] flex-col overscroll-none",
        "[--page-sticky-height:calc(var(--page-height,100svh)-3rem)] [--page-sticky-top:1.5rem]",
        contentWidth === "fill" ? "overflow-hidden" : "overflow-y-auto",
      )}
    >
      <div
        class={cn(
          "flex flex-1 flex-col gap-6",
          widthClasses[contentWidth],
          contentClass,
        )}
      >
        {#if description}
          <p class="-mb-2 text-sm text-pretty text-muted-foreground">
            {description}
          </p>
        {/if}
        {@render children()}
      </div>
    </div>
  {/if}
</div>
