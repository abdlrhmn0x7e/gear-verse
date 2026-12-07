<script lang="ts">
  import Logo from "#lib/components/logo.svelte";
  import * as DrawerDialog from "#lib/components/ui/drawer-dialog/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import GoogleSignInButton from "./google-sign-in-button.svelte";

  let {
    open = $bindable(false),
    callbackURL = "/",
  }: {
    open?: boolean;
    /** where Google sends the visitor back to once they're signed in */
    callbackURL?: string;
  } = $props();
</script>

<!-- opened by a button outside, which loads it on demand and gets focus back when it closes -->
<DrawerDialog.Root bind:open>
  <DrawerDialog.Content>
    <DrawerDialog.Header class="gap-1">
      <Logo class="mx-auto mb-2 h-16" />
      <DrawerDialog.Title class="text-center text-2xl">
        {m.auth_welcome()}
      </DrawerDialog.Title>
      <DrawerDialog.Description class="text-center">
        {m.auth_welcomeDescription()}
      </DrawerDialog.Description>
    </DrawerDialog.Header>

    <DrawerDialog.Body class="flex flex-col items-center gap-3">
      <GoogleSignInButton size="lg" class="w-full" {callbackURL} />
      <p class="text-center text-sm text-muted-foreground">
        {m.auth_newHere()}
      </p>
    </DrawerDialog.Body>
  </DrawerDialog.Content>
</DrawerDialog.Root>
