<script lang="ts">
  import CloudIcon from "~icons/lucide/cloud";
  import GoogleLogo from "#lib/components/auth/google-logo.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  /**
   * Guests shop on an anonymous session, so their orders live in this browser only. Signing in with Google moves them
   * onto the account (the anonymous plugin's onLinkAccount), and Google sends them back to `callbackURL`.
   */
  let {
    callbackURL,
    class: className,
  }: { callbackURL: string; class?: string } = $props();

  let loginWanted = $state(false);
  let loginOpen = $state(false);
</script>

<section
  aria-labelledby="save-orders-title"
  class={cn(
    "flex flex-col gap-4 rounded-3xl bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6",
    className,
  )}
>
  <div class="flex gap-3">
    <CloudIcon
      class="mt-0.5 size-5 shrink-0 text-muted-foreground"
      stroke-width="1.5"
    />
    <div class="min-w-0">
      <h2 id="save-orders-title" class="font-medium">
        {m.auth_saveOrders_title()}
      </h2>
      <p class="text-sm text-pretty text-muted-foreground">
        {m.auth_saveOrders_description()}
      </p>
    </div>
  </div>

  <Button
    variant="outline"
    size="lg"
    class="shrink-0"
    onclick={() => {
      loginWanted = true;
      loginOpen = true;
    }}
  >
    <GoogleLogo data-icon="inline-start" class="size-[18px]" />
    {m.auth_continueWithGoogle()}
  </Button>
</section>

<!-- loaded on the first press: most guests never open it -->
{#if loginWanted}
  {#await import("#lib/components/auth/login-dialog.svelte") then { default: LoginDialog }}
    <LoginDialog bind:open={loginOpen} {callbackURL} />
  {/await}
{/if}
