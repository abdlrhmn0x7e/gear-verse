<script lang="ts">
  import ShieldCheckIcon from "~icons/lucide/shield-check";
  import ShieldMinusIcon from "~icons/lucide/shield-minus";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { SetUserRoleInput } from "#lib/schemas/contracts/admin/users.ts";
  import { trpc } from "#lib/trpc.ts";
  import type { UserRow } from "./users.ts";

  /** Confirms switching a user between customer and admin. */
  let { user, open = $bindable(false) }: { user: UserRow; open?: boolean } =
    $props();

  const queryClient = useQueryClient();
  const promoting = $derived(user.role !== "admin");

  const setRole = createMutation(() => ({
    mutationFn: (input: SetUserRoleInput) =>
      trpc.admin.users.mutations.setRole.mutate(input),
    onSuccess: () => {
      toast.success(
        promoting
          ? `${user.name} is now an admin`
          : `${user.name} is now a customer`,
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      open = false;
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't change the role"),
  }));
</script>

<ConfirmDialog
  bind:open
  variant="default"
  title={promoting
    ? `Make ${user.name} an admin?`
    : `Make ${user.name} a customer?`}
  description={promoting
    ? "They'll get full access to this admin: products, orders, users and store settings."
    : "They'll lose access to this admin. Their account and orders stay as they are."}
  confirmLabel={promoting ? "Make admin" : "Make customer"}
  confirmIcon={promoting ? ShieldCheckIcon : ShieldMinusIcon}
  pending={setRole.isPending}
  onConfirm={() =>
    setRole.mutate({ userId: user.id, role: promoting ? "admin" : "user" })}
/>
