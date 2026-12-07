<script lang="ts" module>
  import { tv } from "tailwind-variants/lite";

  const spinnerVariants = tv({
    base: "animate-spin",
    variants: {
      size: {
        small: "h-4 w-4",
        medium: "h-6 w-6",
        large: "h-8 w-8",
        page: "h-10 w-10",
      },
    },
  });
</script>

<script lang="ts">
  import LoaderIcon from "~icons/lucide/loader";
  import { cn } from "#lib/utils/cn.ts";
  import type { SVGAttributes } from "svelte/elements";

  let {
    size = "medium",
    class: className,
    ...restProps
  }: SVGAttributes<SVGSVGElement> & {
    size?: "small" | "medium" | "large" | "page";
  } = $props();
</script>

<LoaderIcon class={cn(spinnerVariants({ size }), className)} {...restProps} />
