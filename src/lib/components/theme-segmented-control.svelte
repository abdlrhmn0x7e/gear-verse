<script lang="ts">
  import { setMode, userPrefersMode } from "mode-watcher";
  import MonitorIcon from "~icons/lucide/monitor";
  import MoonIcon from "~icons/lucide/moon";
  import SunIcon from "~icons/lucide/sun";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  let { class: className }: { class?: string } = $props();

  const options = [
    { value: "light", icon: SunIcon, label: m.nav_theme_light },
    { value: "dark", icon: MoonIcon, label: m.nav_theme_dark },
    { value: "system", icon: MonitorIcon, label: m.nav_theme_system },
  ] as const;
</script>

<!-- light, dark or system for menus; the stored choice is browser-only, so render it inside something that mounts there -->
<div
  role="group"
  aria-label={m.nav_theme_label()}
  class={cn("flex rounded-full bg-accent p-1", className)}
>
  {#each options as option (option.value)}
    <button
      type="button"
      aria-pressed={userPrefersMode.current === option.value}
      onclick={() => setMode(option.value)}
      class="relative flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-[background-color,color] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-focus aria-pressed:bg-background aria-pressed:text-foreground pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-11 pointer-coarse:after:-translate-y-1/2"
    >
      <option.icon class="size-4" />
      {option.label()}
    </button>
  {/each}
</div>
