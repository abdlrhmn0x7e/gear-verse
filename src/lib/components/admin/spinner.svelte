<script lang="ts">
  import LoaderIcon from "~icons/lucide/loader";
  import { cn } from "#lib/utils/cn.ts";
  import type { SVGAttributes } from "svelte/elements";

  let { class: className, ...rest }: SVGAttributes<SVGSVGElement> = $props();
</script>

<LoaderIcon class={cn("size-4 animate-spin", className)} {...rest} />
