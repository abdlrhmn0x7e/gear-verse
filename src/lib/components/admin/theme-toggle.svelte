<script lang="ts">
  import MoonIcon from "~icons/lucide/moon";
  import SunIcon from "~icons/lucide/sun";
  import { mode, setMode } from "mode-watcher";
  import { Button } from "#lib/components/ui/button/index.ts";
</script>

<!-- the mode is unknown on the server, so both icons render and the dark class picks one -->
<Button
  variant="ghost"
  size="icon-lg"
  aria-label="Toggle theme"
  onclick={() => setMode(mode.current === "dark" ? "light" : "dark")}
>
  <SunIcon
    class="scale-100 rotate-0 transition-[scale,rotate] duration-200 dark:scale-0 dark:-rotate-90"
  />
  <MoonIcon
    class="absolute scale-0 rotate-90 transition-[scale,rotate] duration-200 dark:scale-100 dark:rotate-0"
  />
</Button>
