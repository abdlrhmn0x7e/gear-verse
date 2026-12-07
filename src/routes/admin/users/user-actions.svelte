<script lang="ts">
  import BanIcon from "~icons/lucide/ban";
  import MoreHorizontalIcon from "~icons/lucide/more-horizontal";
  import ReceiptTextIcon from "~icons/lucide/receipt-text";
  import ShieldCheckIcon from "~icons/lucide/shield-check";
  import ShieldMinusIcon from "~icons/lucide/shield-minus";
  import UndoIcon from "~icons/lucide/undo";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import type { UserRow } from "./users.ts";

  // the page holds one role dialog and one ban dialog for every row
  let {
    user,
    onViewOrders,
    onChangeRole,
    onBan,
  }: {
    user: UserRow;
    onViewOrders: () => void;
    onChangeRole: () => void;
    onBan: () => void;
  } = $props();

  const queryClient = useQueryClient();
  const isAdmin = $derived(user.role === "admin");

  const unban = createMutation(() => ({
    mutationFn: () =>
      trpc.admin.users.mutations.unban.mutate({ userId: user.id }),
    onSuccess: () => {
      toast.success(`${user.name} is no longer banned`);
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (error) => toast.error(error.message || "Couldn't unban the user"),
  }));
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="ghost" size="icon-sm">
        <span class="sr-only">Actions for {user.name}</span>
        <MoreHorizontalIcon />
      </Button>
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="end" class="w-56">
    <DropdownMenu.Group>
      <DropdownMenu.Label class="truncate">{user.name}</DropdownMenu.Label>
      <DropdownMenu.Item onSelect={onViewOrders}>
        <ReceiptTextIcon />
        View orders
      </DropdownMenu.Item>
      <!-- the server refuses these on your own account too -->
      <DropdownMenu.Item disabled={user.isSelf} onSelect={onChangeRole}>
        {#if isAdmin}<ShieldMinusIcon />{:else}<ShieldCheckIcon />{/if}
        {isAdmin ? "Make customer" : "Make admin"}
      </DropdownMenu.Item>
    </DropdownMenu.Group>
    <DropdownMenu.Separator />
    {#if user.banned}
      <DropdownMenu.Item
        disabled={unban.isPending}
        onSelect={() => unban.mutate()}
      >
        <UndoIcon />
        Unban
      </DropdownMenu.Item>
    {:else}
      <DropdownMenu.Item
        variant="destructive"
        disabled={user.isSelf}
        onSelect={onBan}
      >
        <BanIcon />
        Ban…
      </DropdownMenu.Item>
    {/if}
  </DropdownMenu.Content>
</DropdownMenu.Root>
