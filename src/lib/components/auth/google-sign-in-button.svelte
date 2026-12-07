<script lang="ts">
  import LoaderIcon from "~icons/lucide/loader";
  import { authClient } from "#lib/auth-client.ts";
  import { Button, type ButtonSize } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import GoogleLogo from "./google-logo.svelte";

  let {
    size,
    class: className,
    callbackURL = "/",
  }: {
    size: ButtonSize;
    class?: string;
    /** where Google sends the visitor back to once they're signed in, in the language they signed in from */
    callbackURL?: string;
  } = $props();

  let pending = $state(false);

  async function signIn() {
    pending = true;
    try {
      // the page leaves for Google, so the spinner stays until it does
      await authClient.signIn.social({
        provider: "google",
        callbackURL: localizeHref(callbackURL),
      });
    } catch {
      pending = false;
    }
  }
</script>

<!-- the site's own outline button carrying Google's full-colour G, never the brand colour -->
<Button
  variant="outline"
  {size}
  class={className}
  disabled={pending}
  onclick={signIn}
>
  {#if pending}
    <LoaderIcon data-icon="inline-start" class="animate-spin" />
  {:else}
    <GoogleLogo data-icon="inline-start" class="size-[18px]" />
  {/if}
  {m.auth_continueWithGoogle()}
</Button>
