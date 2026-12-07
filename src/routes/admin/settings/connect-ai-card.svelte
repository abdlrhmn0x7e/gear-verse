<script lang="ts">
  import IconLink from "~icons/tabler/link";
  import { PUBLIC_APP_URL } from "$app/env/public";
  import { Clipboard } from "#lib/admin/clipboard.svelte.ts";
  import CopyIconSwap from "#lib/components/admin/copy-icon-swap.svelte";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import * as Tabs from "#lib/components/ui/tabs/index.ts";
  import SettingsSection from "./settings-section.svelte";

  const mcpUrl = `${PUBLIC_APP_URL}/api/mcp`;

  const steps = {
    chatgpt: [
      "In ChatGPT, open Settings → Security and login and turn on Developer mode.",
      "Add a new app and paste the URL.",
      "Sign in with your Google admin account when asked.",
    ],
    claude: [
      "In Claude, open Settings → Connectors.",
      'Choose "Add custom connector" and paste the URL.',
      "Sign in with your Google admin account when asked.",
    ],
  };

  const clipboard = new Clipboard();
</script>

<SettingsSection
  title="Connect ChatGPT or Claude"
  description="Add and edit products and stock from chat. New products are saved as drafts."
>
  <div class="flex flex-col gap-5">
    <InputGroup.Root class="max-w-md">
      <InputGroup.Addon>
        <IconLink aria-hidden="true" stroke-width="1.75" />
      </InputGroup.Addon>
      <InputGroup.Input
        readonly
        value={mcpUrl}
        aria-label="Connection URL"
        onfocus={(event) => event.currentTarget.select()}
        class="focus-visible:outline-none"
      />
      <InputGroup.Addon align="inline-end">
        <InputGroup.Button
          variant="outline"
          onclick={() =>
            clipboard.copy(mcpUrl, {
              success: "Connection URL copied",
              error: "Couldn't copy the URL. Select it and copy it instead.",
            })}
        >
          <CopyIconSwap copied={clipboard.copied} />
          {clipboard.copied ? "Copied" : "Copy"}
        </InputGroup.Button>
      </InputGroup.Addon>
    </InputGroup.Root>

    <Tabs.Root value="chatgpt">
      <Tabs.List variant="line">
        <Tabs.Trigger value="chatgpt">ChatGPT</Tabs.Trigger>
        <Tabs.Trigger value="claude">Claude</Tabs.Trigger>
      </Tabs.List>
      {#each ["chatgpt", "claude"] as const as app (app)}
        <Tabs.Content value={app}>
          <ol
            class="list-decimal space-y-1.5 ps-5 pt-2 text-pretty text-muted-foreground marker:tabular-nums"
          >
            {#each steps[app] as step (step)}
              <li>{step}</li>
            {/each}
          </ol>
        </Tabs.Content>
      {/each}
    </Tabs.Root>

    <p class="text-xs text-muted-foreground">
      Only admins can connect. Anyone else is refused at sign-in.
    </p>
  </div>
</SettingsSection>
