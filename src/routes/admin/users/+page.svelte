<script lang="ts">
  import UsersIcon from "~icons/lucide/users";
  import { createQuery, keepPreviousData } from "@tanstack/svelte-query";
  import {
    createTable,
    renderComponent,
    renderSnippet,
  } from "@tanstack/svelte-table";
  import { format, formatDistanceToNowStrict } from "date-fns";
  import { urlListState } from "#lib/admin/list-table.svelte.ts";
  import FilterPill from "#lib/components/admin/filter-pill.svelte";
  import ListGrid from "#lib/components/admin/list-grid.svelte";
  import ListStat from "#lib/components/admin/list-stat.svelte";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import SearchInput from "#lib/components/admin/search-input.svelte";
  import {
    dataGridFeatures,
    DataGridPagination,
    sortHeader,
    type DataGridColumn,
  } from "#lib/components/data-grid/index.ts";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import { queryState } from "#lib/query-state.svelte.ts";
  import {
    userRoles,
    userStatuses,
  } from "#lib/schemas/contracts/admin/users.ts";
  import { trpc } from "#lib/trpc.ts";
  import BanUserDialog from "./ban-user-dialog.svelte";
  import ChangeRoleDialog from "./change-role-dialog.svelte";
  import UserActions from "./user-actions.svelte";
  import UserOrdersDrawer from "./user-orders-drawer.svelte";
  import {
    userRoleMap,
    userStatusMap,
    usersInput,
    usersKey,
    usersQuery,
    type UserRow,
  } from "./users.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const params = queryState(usersQuery);
  const input = $derived(usersInput(params));

  const users = createQuery(() => ({
    queryKey: usersKey(input),
    queryFn: () => trpc.admin.users.queries.getManagePage.query(input),
    // the server's rows serve the filters it loaded them for
    initialData:
      JSON.stringify(input) === JSON.stringify(data.input)
        ? data.users
        : undefined,
    placeholderData: keepPreviousData,
  }));
  const rows = $derived(users.data?.data ?? []);

  // the box shows each keystroke and the URL follows once typing pauses; Back puts the URL's search back in the box
  let search = $derived(params.search);
  const filtered = $derived(!!(params.search || params.role || params.status));

  const openOrders = (user: UserRow) => params.set({ ordersOf: user.id });

  // one dialog of each kind for every row; the user stays set while they close
  let selected = $state<UserRow | null>(null);
  let dialog = $state<"role" | "ban" | null>(null);
  const openDialog = (user: UserRow, kind: "role" | "ban") => {
    selected = user;
    dialog = kind;
  };

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");

  const columns: DataGridColumn<UserRow>[] = [
    {
      accessorKey: "name",
      header: sortHeader("User"),
      cell: ({ row }) => renderSnippet(userCell, row.original),
      meta: { headerTitle: "User", headerClassName: "w-full" },
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => renderSnippet(roleCell, row.original),
      enableSorting: false,
    },
    {
      accessorKey: "orderCount",
      header: sortHeader("Orders"),
      meta: {
        headerTitle: "Orders",
        headerClassName: "text-end",
        cellClassName: "text-end tabular-nums",
      },
    },
    {
      accessorKey: "createdAt",
      header: sortHeader("Joined"),
      cell: ({ row }) => format(row.original.createdAt, "dd MMM, yyyy"),
      meta: {
        headerTitle: "Joined",
        headerClassName: "hidden md:table-cell",
        cellClassName:
          "hidden text-muted-foreground tabular-nums md:table-cell",
      },
    },
    {
      accessorKey: "lastActiveAt",
      header: sortHeader("Last active"),
      cell: ({ row }) => renderSnippet(lastActiveCell, row.original),
      sortUndefined: "last",
      meta: {
        headerTitle: "Last active",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
      },
    },
    {
      accessorKey: "banned",
      header: "Status",
      cell: ({ row }) => renderSnippet(statusCell, row.original),
      enableSorting: false,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) =>
        renderComponent(UserActions, {
          user: row.original,
          onViewOrders: () => openOrders(row.original),
          onChangeRole: () => openDialog(row.original, "role"),
          onBan: () => openDialog(row.original, "ban"),
        }),
      enableSorting: false,
      meta: { headerTitle: "Actions", cellClassName: "text-end" },
    },
  ];

  const table = createTable({
    features: dataGridFeatures,
    columns,
    get data() {
      return rows;
    },
    getRowId: (row) => String(row.id),
    ...urlListState(params),
  });
</script>

{#snippet userCell(user: UserRow)}
  <div class="flex min-w-0 items-center gap-3">
    <Avatar.Root>
      {#if user.image}<Avatar.Image src={user.image} alt="" />{/if}
      <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
    </Avatar.Root>
    <div class="flex min-w-0 flex-col">
      <span class="flex items-center gap-2 font-medium">
        <span class="truncate">{user.name}</span>
        {#if user.isSelf}
          <span class="text-xs font-normal text-muted-foreground">You</span>
        {/if}
      </span>
      <span class="max-w-64 truncate text-xs text-muted-foreground">
        {user.email}
      </span>
    </div>
  </div>
{/snippet}

{#snippet roleCell(user: UserRow)}
  {@const role = userRoleMap[user.role === "admin" ? "admin" : "user"]}
  <Badge variant={user.role === "admin" ? "brand" : "secondary"}>
    <role.icon />
    {role.label}
  </Badge>
{/snippet}

{#snippet lastActiveCell(user: UserRow)}
  {#if user.lastActiveAt}
    <time
      datetime={user.lastActiveAt.toISOString()}
      title={format(user.lastActiveAt, "dd MMM yyyy, HH:mm")}
      class="text-muted-foreground"
    >
      {formatDistanceToNowStrict(user.lastActiveAt, { addSuffix: true })}
    </time>
  {:else}
    <span class="text-muted-foreground">Never</span>
  {/if}
{/snippet}

{#snippet statusCell(user: UserRow)}
  {#if !user.banned}
    <Badge variant="success">Active</Badge>
  {:else}
    <Tooltip.Root>
      <Tooltip.Trigger class="inline-flex items-center gap-2">
        <Badge variant="error">Banned</Badge>
        <span class="text-xs text-muted-foreground">
          {user.banExpiresAt
            ? `Until ${format(user.banExpiresAt, "dd MMM")}`
            : "Permanent"}
        </span>
      </Tooltip.Trigger>
      <Tooltip.Content class="max-w-64 text-pretty">
        {user.banReason ?? "No reason given"}
      </Tooltip.Content>
    </Tooltip.Root>
  {/if}
{/snippet}

<PageLayout title="Users" contentWidth="table">
  {#snippet toolbar()}
    <SearchInput
      bind:value={search}
      oninput={() =>
        params.set({ search, page: null }, { debounce: 300, replace: true })}
      placeholder="Search by name or email"
      aria-label="Search users by name or email"
      class="w-full sm:w-64"
    />
    <FilterPill
      label="Role"
      value={params.role}
      options={userRoles.map((role) => ({ value: role, ...userRoleMap[role] }))}
      onChange={(role) => params.set({ role, page: null })}
    />
    <FilterPill
      label="Status"
      value={params.status}
      options={userStatuses.map((status) => ({
        value: status,
        ...userStatusMap[status],
      }))}
      onChange={(status) => params.set({ status, page: null })}
    />
  {/snippet}

  <ListGrid
    {table}
    isLoading={users.isPending}
    isFetching={users.isFetching}
    onRowClick={openOrders}
    noun={["user", "users"]}
    empty={filtered
      ? {
          title: "No users match these filters",
          description: "Try a different name, email, role or status.",
          icon: UsersIcon,
        }
      : {
          title: "No users yet",
          description:
            "People who create an account show up here. Guest checkouts don't.",
          icon: UsersIcon,
        }}
  >
    {#snippet stats()}
      <ListStat
        value={rows.filter((user) => user.role === "admin").length}
        label="admins"
      />
      <ListStat
        value={rows.filter((user) => user.banned).length}
        label="banned"
      />
      <ListStat><DataGridPagination {table} /></ListStat>
    {/snippet}
  </ListGrid>

  {#if selected}
    <ChangeRoleDialog
      user={selected}
      bind:open={
        () => dialog === "role", (open) => (dialog = open ? "role" : null)
      }
    />
    <!-- a fresh form per user, so one user's reason never shows on the next -->
    {#key selected.id}
      <BanUserDialog
        user={selected}
        bind:open={
          () => dialog === "ban", (open) => (dialog = open ? "ban" : null)
        }
      />
    {/key}
  {/if}

  <UserOrdersDrawer
    userId={params.ordersOf}
    onClose={() => params.set({ ordersOf: null })}
  />
</PageLayout>
