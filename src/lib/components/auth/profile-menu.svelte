<script lang="ts">
  import { setMode, userPrefersMode } from "mode-watcher";
  import CheckIcon from "~icons/lucide/check";
  import LogOutIcon from "~icons/lucide/log-out";
  import MonitorIcon from "~icons/lucide/monitor";
  import MoonIcon from "~icons/lucide/moon";
  import PackageOpenIcon from "~icons/lucide/package-open";
  import SunIcon from "~icons/lucide/sun";
  import type { User } from "#lib/auth-client.ts";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import { signOut } from "./sign-out.ts";

  let { user, class: className }: { user: User; class?: string } = $props();

  const themes = [
    { value: "light", icon: SunIcon, label: m.nav_theme_light },
    { value: "dark", icon: MoonIcon, label: m.nav_theme_dark },
    { value: "system", icon: MonitorIcon, label: m.nav_theme_system },
  ] as const;
</script>

{#snippet avatar()}
  <Avatar.Root>
    <Avatar.Image src={user.image ?? undefined} alt={user.name} />
    <Avatar.Fallback>{user.name?.charAt(0)}</Avatar.Fallback>
  </Avatar.Root>
{/snippet}

<DropdownMenu.Root>
  <DropdownMenu.Trigger
    class={cn(
      "cursor-pointer rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
      className,
    )}
  >
    {@render avatar()}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content
    class="min-w-56"
    align="end"
    sideOffset={8}
    preventScroll={false}
  >
    <DropdownMenu.Group>
      <DropdownMenu.Label class="p-0 font-normal">
        <div class="flex items-center gap-2 px-1 py-1.5 text-start text-sm">
          {@render avatar()}
          <div class="grid flex-1 text-start text-sm leading-tight">
            <span class="truncate font-medium">{user.name}</span>
            <span class="truncate text-xs text-muted-foreground">
              {user.email}
            </span>
          </div>
        </div>
      </DropdownMenu.Label>
    </DropdownMenu.Group>
    <DropdownMenu.Separator />

    <DropdownMenu.Sub>
      <DropdownMenu.SubTrigger>
        <SunIcon
          class="me-1 h-[1.2rem] w-[1.2rem] scale-100 rotate-0 text-muted-foreground transition-all dark:scale-0 dark:-rotate-90"
        />
        <MoonIcon
          class="absolute me-1 h-[1.2rem] w-[1.2rem] scale-0 rotate-90 text-muted-foreground transition-all dark:scale-100 dark:rotate-0"
        />
        {m.nav_theme_label()}
      </DropdownMenu.SubTrigger>
      <DropdownMenu.SubContent>
        {#each themes as theme (theme.value)}
          <DropdownMenu.Item onSelect={() => setMode(theme.value)}>
            {#if userPrefersMode.current === theme.value}
              <CheckIcon />
            {:else}
              <theme.icon />
            {/if}
            {theme.label()}
          </DropdownMenu.Item>
        {/each}
      </DropdownMenu.SubContent>
    </DropdownMenu.Sub>
    <DropdownMenu.Item>
      {#snippet child({ props })}
        <a href={localizeHref("/orders")} {...props}>
          <PackageOpenIcon />
          {m.auth_orders()}
        </a>
      {/snippet}
    </DropdownMenu.Item>
    <DropdownMenu.Item onSelect={signOut}>
      <LogOutIcon />
      {m.nav_signOut()}
    </DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu.Root>
