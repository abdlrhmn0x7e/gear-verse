<script lang="ts">
  import { mode, setMode } from "mode-watcher";
  import MoonIcon from "~icons/lucide/moon";
  import SunIcon from "~icons/lucide/sun";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { m } from "#lib/paraglide/messages.js";

  let { class: className }: { class?: string } = $props();
</script>

<!-- the theme is unknown on the server, so both icons render and the `dark` class picks one -->
<Button
  variant="ghost"
  size="icon-lg"
  aria-label={m.nav_theme_toggle()}
  class={className}
  onclick={() => setMode(mode.current === "dark" ? "light" : "dark")}
>
  <SunIcon
    class="scale-100 rotate-0 transition-[scale,rotate] duration-200 dark:scale-0 dark:-rotate-90"
  />
  <MoonIcon
    class="absolute scale-0 rotate-90 transition-[scale,rotate] duration-200 dark:scale-100 dark:rotate-0"
  />
</Button>
