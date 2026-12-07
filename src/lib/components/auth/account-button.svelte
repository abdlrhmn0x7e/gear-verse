<script lang="ts">
  import LogInIcon from "~icons/lucide/log-in";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import { account, signedInUser } from "./account.svelte.ts";

  let { class: className }: { class?: string } = $props();

  const loadLoginDialog = () => import("./login-dialog.svelte");
  const loadProfileMenu = () => import("./profile-menu.svelte");

  let loginOpen = $state(false);
  let loginWanted = $state(false);
  const user = $derived(signedInUser());
</script>

{#snippet signInShape(props: Record<string, unknown>)}
  <Button variant="outline" {...props}>
    <LogInIcon data-icon="inline-start" />
    {m.nav_signIn()}
  </Button>
{/snippet}

{#snippet avatarShape()}
  <span aria-hidden="true" class={cn("size-8 rounded-full", className)}></span>
{/snippet}

{#if account.pending}
  <!-- the space is held in the shape the last visit ended with, without painting a placeholder -->
  <span
    aria-hidden="true"
    class={cn(
      "invisible in-data-[account=admin]:hidden in-data-[account=user]:hidden",
      className,
    )}
  >
    {@render signInShape({ tabindex: -1 })}
  </span>
  <span
    class="hidden in-data-[account=admin]:contents in-data-[account=user]:contents"
  >
    {@render avatarShape()}
  </span>
{:else if user}
  {#await loadProfileMenu()}
    {@render avatarShape()}
  {:then { default: ProfileMenu }}
    <ProfileMenu {user} class={className} />
  {/await}
{:else}
  {@render signInShape({
    class: className,
    "aria-haspopup": "dialog",
    onpointerenter: loadLoginDialog,
    onfocus: loadLoginDialog,
    onclick: () => {
      loginWanted = true;
      loginOpen = true;
    },
  })}
  {#if loginWanted}
    {#await loadLoginDialog() then { default: LoginDialog }}
      <LoginDialog bind:open={loginOpen} />
    {/await}
  {/if}
{/if}
