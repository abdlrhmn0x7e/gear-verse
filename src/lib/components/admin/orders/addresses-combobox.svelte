<script lang="ts">
  import CircleXIcon from "~icons/lucide/circle-x";
  import PencilIcon from "~icons/lucide/pencil";
  import type { CreateAddressInput } from "#lib/schemas/entities/address.ts";
  import type { OrderAddressEdit } from "#lib/schemas/entities/order.ts";
  import PlusIcon from "~icons/lucide/plus";
  import UserIcon from "~icons/lucide/user";
  import HomeIcon from "~icons/tabler/home";
  import HomeOffIcon from "~icons/tabler/home-off";
  import PhoneIcon from "~icons/tabler/phone";
  import { createQuery } from "@tanstack/svelte-query";
  import { formatStreetLine } from "#lib/address.ts";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import AddAddressDialog from "./add-address-dialog.svelte";

  /** The chosen customer's addresses; disabled until a customer is chosen. */
  let {
    userId,
    value,
    onValueChange,
    order,
    edit = $bindable(),
    onEditAddress,
    id,
    "aria-invalid": ariaInvalid,
  }: {
    userId: number | null;
    value: number;
    onValueChange: (value: number) => void;
    order?: {
      userId: number;
      address: CreateAddressInput & { id: number };
    };
    edit?: OrderAddressEdit;
    onEditAddress: (address: CreateAddressInput) => void;
    id?: string;
    "aria-invalid"?: boolean;
  } = $props();

  let open = $state(false);
  let adding = $state(false);

  const addresses = createQuery(() => ({
    queryKey: ["admin", "addresses", "findByUserId", { userId: userId ?? 0 }],
    queryFn: () =>
      trpc.admin.addresses.queries.findByUserId.query({ userId: userId ?? 0 }),
    enabled: !!userId,
  }));
  // An order-only address may no longer be in the customer's address book.
  const options = $derived.by(() => {
    const saved = addresses.data ?? [];
    if (
      order &&
      order.userId === userId &&
      !saved.some((a) => a.id === order.address.id)
    ) {
      return [order.address, ...saved];
    }
    return saved;
  });
  const current = $derived(
    edit?.address ?? options.find((address) => address.id === value),
  );

  function choose(next: number) {
    if (next !== value) onValueChange(next);
    open = false;
  }
</script>

{#if !userId}
  <Command.Trigger {id} disabled>
    <HomeOffIcon class="text-muted-foreground" />
    <span class="truncate text-muted-foreground">Select a customer first</span>
  </Command.Trigger>
{:else if addresses.isError}
  <Command.Trigger {id} aria-invalid="true" disabled>
    <CircleXIcon class="text-destructive" />
    <span class="truncate">Couldn't load addresses</span>
  </Command.Trigger>
{:else if !addresses.data}
  <Command.Trigger {id} disabled>
    <Spinner />
    <span class="truncate text-muted-foreground">Loading addresses</span>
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
            <HomeIcon />
            <span class="truncate capitalize">
              {current.governorate.toLowerCase()}, {current.city} -
              {formatStreetLine(current)}
            </span>
          {:else}
            <UserIcon class="text-muted-foreground" />
            <span class="truncate text-muted-foreground">
              Select an address
            </span>
          {/if}
        </Command.Trigger>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content>
      <Command.Root>
        <Command.Input placeholder="Search addresses" />
        <Command.List>
          <Command.Empty>No addresses found</Command.Empty>
          <Command.Group>
            {#each options as address (address.id)}
              <Command.Item
                value={`${address.id}-${address.fullName}-${address.city}-${address.governorate}-${address.address}`}
                data-checked={value === address.id}
                onSelect={() => choose(address.id)}
              >
                <HomeIcon class="text-muted-foreground" />
                <div class="flex min-w-0 flex-col">
                  <span class="truncate capitalize">
                    {address.governorate.toLowerCase()}, {address.city} -
                    {address.address}
                  </span>
                  <span
                    class="flex items-center gap-1 text-xs font-normal text-muted-foreground"
                  >
                    <PhoneIcon class="size-3" />
                    {address.phoneNumber}
                  </span>
                </div>
              </Command.Item>
            {/each}
          </Command.Group>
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
            Add Address
          </Button>
        </Command.Footer>
      </Command.Root>
    </Popover.Content>
  </Popover.Root>
  {#if order && current}
    <div class="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onclick={() => onEditAddress(current)}
      >
        <PencilIcon data-icon="inline-start" />
        Edit address
      </Button>
      {#if edit}
        <span class="text-xs text-muted-foreground">Edited for this order</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onclick={() => (edit = undefined)}
        >
          Undo
        </Button>
      {/if}
    </div>
  {/if}
  <AddAddressDialog {userId} bind:open={adding} />
{/if}
