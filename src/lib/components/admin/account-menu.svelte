<script lang="ts">
  import Logout03Icon from "~icons/hugeicons/logout-03";
  import Store01Icon from "~icons/hugeicons/store-01";
  import { page } from "$app/state";
  import { authClient } from "#lib/auth-client.ts";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";

  // the admin layout loads the signed-in admin, so the pill renders with the page
  const user = $derived(page.data.user);

  let signingOut = $state(false);

  async function signOut() {
    signingOut = true;
    const { error } = await authClient.signOut();
    if (error) {
      signingOut = false;
      return;
    }
    // a full load, so the store renders without the admin document
    location.assign("/");
  }
</script>

{#if user}
  <DropdownMenu.Root>
    <DropdownMenu.Trigger
      aria-label="Account: {user.name}"
      class="surface-control inline-flex h-[30px] max-w-48 shrink-0 items-center gap-1.5 rounded-full p-1 text-xs font-medium text-foreground transition-[background-color,color,box-shadow] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-2 sm:pe-2.5"
    >
      <Avatar.Root class="size-[22px]">
        <Avatar.Image src={user.image ?? undefined} alt="" />
        <Avatar.Fallback class="text-[0.625rem]">
          {user.name.charAt(0)}
        </Avatar.Fallback>
      </Avatar.Root>
      <span class="truncate max-sm:hidden">{user.name}</span>
    </DropdownMenu.Trigger>
    <DropdownMenu.Content align="end" class="min-w-56">
      <DropdownMenu.Group>
        <DropdownMenu.Label class="flex flex-col gap-0.5">
          <span class="truncate text-sm font-medium text-foreground">
            {user.name}
          </span>
          <span class="truncate">{user.email}</span>
        </DropdownMenu.Label>
      </DropdownMenu.Group>
      <DropdownMenu.Separator />
      <DropdownMenu.Group>
        <DropdownMenu.Item>
          {#snippet child({ props })}
            <a href="/" data-sveltekit-reload {...props}>
              <Store01Icon stroke-width="2" />
              Back to store
            </a>
          {/snippet}
        </DropdownMenu.Item>
        <DropdownMenu.Item disabled={signingOut} onSelect={signOut}>
          <Logout03Icon stroke-width="2" />
          Sign out
        </DropdownMenu.Item>
      </DropdownMenu.Group>
    </DropdownMenu.Content>
  </DropdownMenu.Root>
{/if}
