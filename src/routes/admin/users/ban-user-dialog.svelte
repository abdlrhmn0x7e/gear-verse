<script lang="ts">
  import BanIcon from "~icons/lucide/ban";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { RadioGroup } from "bits-ui";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import Spinner from "#lib/components/admin/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import {
    banUserInputSchema,
    type BanDuration,
    type BanUserInput,
  } from "#lib/schemas/contracts/admin/users.ts";
  import { trpc } from "#lib/trpc.ts";
  import type { UserRow } from "./users.ts";

  /** Bans a user for a while or for good, signing them out everywhere. */
  let { user, open = $bindable(false) }: { user: UserRow; open?: boolean } =
    $props();

  const durations: { value: BanDuration; label: string }[] = [
    { value: "1d", label: "1 day" },
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "permanent", label: "Permanent" },
  ];

  const queryClient = useQueryClient();
  const formId = $props.id();

  const ban = createMutation(() => ({
    mutationFn: (input: BanUserInput) =>
      trpc.admin.users.mutations.ban.mutate(input),
    onSuccess: () => {
      toast.success(`${user.name} is banned`);
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      open = false;
      form.reset();
    },
    onError: (error) => toast.error(error.message || "Couldn't ban the user"),
  }));

  const schema = zod4(banUserInputSchema.omit({ userId: true }));
  const form = superForm(defaults({ reason: "", duration: "7d" }, schema), {
    SPA: true,
    id: formId,
    validators: schema,
    resetForm: false,
    onUpdate: ({ form }) => {
      if (form.valid) ban.mutate({ ...form.data, userId: user.id });
    },
  });
  const { form: values, enhance } = form;
</script>

<Dialog.Root bind:open>
  <!-- controls inherit the dialog's elevation variable; they stay flat -->
  <Dialog.Content class="[&_[data-slot]]:[--surface-shadow:none]">
    <Dialog.Header>
      <Dialog.Title>Ban {user.name}</Dialog.Title>
      <Dialog.Description>
        They're signed out everywhere and can't sign in until the ban ends.
      </Dialog.Description>
    </Dialog.Header>

    <Dialog.Body>
      <form id={formId} method="POST" use:enhance class="flex flex-col gap-5">
        <Form.Field {form} name="duration">
          <Form.Control>
            {#snippet children({ props })}
              <Form.Label>Length</Form.Label>
              <RadioGroup.Root
                {...props}
                bind:value={$values.duration}
                orientation="horizontal"
                class="surface-control flex w-full rounded-full"
              >
                {#each durations as duration (duration.value)}
                  <RadioGroup.Item
                    value={duration.value}
                    class="h-9 flex-1 rounded-full px-3 text-sm font-medium transition-[background-color,color] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 data-checked:bg-selected data-checked:text-selected-foreground"
                  >
                    {duration.label}
                  </RadioGroup.Item>
                {/each}
              </RadioGroup.Root>
            {/snippet}
          </Form.Control>
          <Form.FieldErrors />
        </Form.Field>

        <Form.Field {form} name="reason">
          <Form.Control>
            {#snippet children({ props })}
              <Form.Label>
                Reason <span class="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Form.Label>
              <Textarea
                {...props}
                bind:value={$values.reason}
                class="h-24 resize-none"
                placeholder="e.g. Repeated fake orders"
              />
            {/snippet}
          </Form.Control>
          <Form.FieldErrors />
        </Form.Field>
      </form>
    </Dialog.Body>

    <Dialog.Footer>
      <Button
        variant="outline"
        disabled={ban.isPending}
        onclick={() => (open = false)}
      >
        Cancel
      </Button>
      <Button
        type="submit"
        form={formId}
        variant="destructive"
        disabled={ban.isPending}
      >
        {#if ban.isPending}<Spinner />{:else}<BanIcon />{/if}
        Ban user
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
