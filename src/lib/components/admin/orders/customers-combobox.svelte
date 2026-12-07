<script lang="ts" module>
  /** What the trigger shows for a customer. */
  export type CustomerOption = {
    id: number;
    name: string;
    image: string | null;
  };
</script>

<script lang="ts">
  import CircleXIcon from "~icons/lucide/circle-x";
  import PlusIcon from "~icons/lucide/plus";
  import UserIcon from "~icons/lucide/user";
  import {
    createInfiniteQuery,
    keepPreviousData,
  } from "@tanstack/svelte-query";
  import { onVisible } from "#lib/admin/orders/on-visible.ts";
  import Spinner from "#lib/components/spinner.svelte";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { debounced } from "#lib/hooks/debounced.svelte.ts";
  import { trpc } from "#lib/trpc.ts";
  import AddCustomerDialog from "./add-customer-dialog.svelte";

  let {
    value,
    onValueChange,
    selected,
    id,
    "aria-invalid": ariaInvalid,
  }: {
    value: number;
    onValueChange: (value: number) => void;
    /** The customer already on the order, shown until the list holds it; the list is paged, so it often doesn't. */
    selected?: CustomerOption | null;
    id?: string;
    "aria-invalid"?: boolean;
  } = $props();

  let open = $state(false);
  let adding = $state(false);
  // a customer picked from a later page or a search stays shown after the list changes
  let picked = $state<CustomerOption | null>(null);
  let search = $state("");
  const query = debounced(() => search, 500);

  const customers = createInfiniteQuery(() => {
    const input = { pageSize: 10, filters: { name: query.current } };
    return {
      queryKey: ["admin", "users", "getPage", input],
      queryFn: ({ pageParam }) =>
        trpc.admin.users.queries.getPage.query({ ...input, cursor: pageParam }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      placeholderData: keepPreviousData,
    };
  });
  const list = $derived(
    customers.data?.pages.flatMap((page) => page.data) ?? [],
  );
  const isSearching = $derived(
    customers.isFetching && !customers.isFetchingNextPage,
  );
  const current = $derived(
    value
      ? [...list, picked, selected].find((customer) => customer?.id === value)
      : undefined,
  );

  function choose(next: number, customer?: CustomerOption) {
    picked = customer ?? null;
    onValueChange(next);
    open = false;
  }
</script>

{#if customers.isPending}
  <Command.Trigger {id} disabled>
    <Spinner />
    <span class="truncate text-muted-foreground">Loading customers</span>
  </Command.Trigger>
{:else if customers.isError}
  <Command.Trigger {id} aria-invalid="true" disabled>
    <CircleXIcon class="text-destructive" />
    <span class="truncate">Couldn't load customers</span>
  </Command.Trigger>
{:else}
  <Popover.Root bind:open>
    <Popover.Trigger>
      {#snippet child({ props })}
        <Command.Trigger
          {...props}
          {id}
          aria-expanded={open}
          aria-invalid={ariaInvalid}
        >
          {#if current}
            <Avatar.Root class="size-5">
              <Avatar.Image src={current.image ?? ""} alt="" />
              <Avatar.Fallback>{current.name?.charAt(0)}</Avatar.Fallback>
            </Avatar.Root>
            <span class="truncate">{current.name}</span>
          {:else}
            <UserIcon class="text-muted-foreground" />
            <span class="truncate text-muted-foreground">
              Select a customer
            </span>
          {/if}
        </Command.Trigger>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content>
      <!-- the server filters by name, so the menu's own matching stays off -->
      <Command.Root shouldFilter={false}>
        <Command.Input
          placeholder="Search customers"
          bind:value={search}
          autocomplete="off"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
        />
        <Command.List>
          {#if isSearching}
            <div class="flex items-center justify-center py-6"><Spinner /></div>
          {:else}
            <Command.Empty>No customers found</Command.Empty>
            <Command.Group>
              {#each list as customer (customer.id)}
                <Command.Item
                  value={`${customer.id}-${customer.name}`}
                  data-checked={value === customer.id}
                  onSelect={() =>
                    customer.id === value
                      ? choose(0)
                      : choose(customer.id, customer)}
                >
                  <Avatar.Root class="size-6">
                    <Avatar.Image src={customer.image ?? ""} alt="" />
                    <Avatar.Fallback>
                      {customer.name?.charAt(0)}
                    </Avatar.Fallback>
                  </Avatar.Root>
                  <span class="truncate">{customer.name}</span>
                </Command.Item>
              {/each}
            </Command.Group>
            {#if customers.hasNextPage}
              <div
                {@attach onVisible(() => void customers.fetchNextPage())}
                class="flex items-center justify-center p-4"
              >
                <Spinner />
              </div>
            {/if}
          {/if}
        </Command.List>
        <Command.Footer>
          <Button
            variant="ghost"
            onclick={() => {
              open = false;
              adding = true;
            }}
          >
            <PlusIcon data-icon="inline-start" />
            Add Customer
          </Button>
        </Command.Footer>
      </Command.Root>
    </Popover.Content>
  </Popover.Root>
{/if}

<AddCustomerDialog bind:open={adding} />
