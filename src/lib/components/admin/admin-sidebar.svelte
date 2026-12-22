<script lang="ts">
  import Archive02Icon from "~icons/hugeicons/archive-02";
  import FolderLibraryIcon from "~icons/hugeicons/folder-library";
  import Home01Icon from "~icons/hugeicons/home-01";
  import Layers01Icon from "~icons/hugeicons/layers-01";
  import Settings01Icon from "~icons/hugeicons/settings-01";
  import ShoppingCart01Icon from "~icons/hugeicons/shopping-cart-01";
  import StarIcon from "~icons/hugeicons/star";
  import Tag01Icon from "~icons/hugeicons/tag-01";
  import TradeMarkIcon from "~icons/hugeicons/trade-mark";
  import UserMultipleIcon from "~icons/hugeicons/user-multiple";
  import { page } from "$app/state";
  import * as Sidebar from "#lib/components/ui/sidebar/index.ts";
  import LogoMark from "./logo-mark.svelte";

  const navGroups = [
    {
      // the opening group needs no heading
      label: null,
      items: [{ title: "Dashboard", href: "/admin", icon: Home01Icon }],
    },
    {
      label: "Catalog",
      items: [
        { title: "Products", href: "/admin/products", icon: Tag01Icon },
        { title: "Inventory", href: "/admin/inventory", icon: Archive02Icon },
        {
          title: "Categories",
          href: "/admin/categories",
          icon: FolderLibraryIcon,
        },
        { title: "Brands", href: "/admin/brands", icon: TradeMarkIcon },
        { title: "Attributes", href: "/admin/attributes", icon: Layers01Icon },
      ],
    },
    {
      label: "Sales",
      items: [
        { title: "Orders", href: "/admin/orders", icon: ShoppingCart01Icon },
        { title: "Reviews", href: "/admin/reviews", icon: StarIcon },
      ],
    },
    {
      label: "Settings",
      items: [
        { title: "Users", href: "/admin/users", icon: UserMultipleIcon },
        {
          title: "Store settings",
          href: "/admin/settings",
          icon: Settings01Icon,
        },
      ],
    },
  ];

  const sidebar = Sidebar.useSidebar();
  // on a phone the navigation covers the page, so following a link closes it
  const closeMobile = () => sidebar.setOpenMobile(false);

  // the longest matching destination: "/admin" prefixes every page, and "/admin/products/12" is still Products
  const activeHref = $derived.by(() => {
    const { pathname } = page.url;
    return navGroups
      .flatMap((group) => group.items.map((item) => item.href))
      .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
      .reduce<string | null>(
        (best, href) => (best && best.length >= href.length ? best : href),
        null,
      );
  });
</script>

<Sidebar.Root collapsible="icon">
  <!-- 58px with its hairline, as tall as the page header: the brand tile and name, back to the store; folded, the tile alone -->
  <Sidebar.Header
    class="h-[58px] shrink-0 flex-row items-center border-b p-3 group-data-[collapsible=icon]:px-2"
  >
    <Sidebar.Menu>
      <Sidebar.MenuItem>
        <!-- a full load, so the store renders without the admin document -->
        <Sidebar.MenuButton
          href="/"
          data-sveltekit-reload
          aria-label="Back to the Gear Verse store"
          tooltip="Back to the store"
          class="h-8 gap-2 p-0! group-data-[collapsible=icon]:p-0! hover:bg-transparent focus-visible:ring-0"
        >
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary shadow-(--control-shadow)"
          >
            <LogoMark class="h-5" />
          </span>
          <span class="flex min-w-0 flex-col leading-tight">
            <span class="truncate text-sm font-medium text-foreground">
              Gear Verse
            </span>
            <span class="truncate text-xs font-normal text-muted-foreground">
              Store admin
            </span>
          </span>
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
    </Sidebar.Menu>
  </Sidebar.Header>

  <Sidebar.Content class="gap-0">
    {#each navGroups as group (group.label)}
      <Sidebar.Group
        class="gap-1 border-b p-3 group-data-[collapsible=icon]:px-2"
      >
        {#if group.label}
          <Sidebar.GroupLabel>{group.label}</Sidebar.GroupLabel>
        {/if}
        <Sidebar.GroupContent>
          <Sidebar.Menu class="gap-0.5">
            {#each group.items as item (item.href)}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton
                  href={item.href}
                  isActive={item.href === activeHref}
                  tooltip={item.title}
                  onclick={closeMobile}
                >
                  <item.icon stroke-width="1.75" />
                  <span>{item.title}</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            {/each}
          </Sidebar.Menu>
        </Sidebar.GroupContent>
      </Sidebar.Group>
    {/each}
  </Sidebar.Content>
</Sidebar.Root>
