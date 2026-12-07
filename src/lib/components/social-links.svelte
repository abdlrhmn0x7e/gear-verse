<script lang="ts">
  import DiscordIcon from "~icons/tabler/brand-discord";
  import FacebookIcon from "~icons/tabler/brand-facebook";
  import InstagramIcon from "~icons/tabler/brand-instagram";
  import TiktokIcon from "~icons/tabler/brand-tiktok";
  import XIcon from "~icons/tabler/brand-x";
  import YoutubeIcon from "~icons/tabler/brand-youtube";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { SocialLink } from "./social-links.ts";

  let {
    links,
    variant = "outline",
    class: className,
  }: {
    links: SocialLink[];
    /** ghost is for menus, where the icons are a footnote rather than a row of outlined controls */
    variant?: "outline" | "ghost";
    class?: string;
  } = $props();

  const icons = {
    instagramUrl: InstagramIcon,
    facebookUrl: FacebookIcon,
    tiktokUrl: TiktokIcon,
    xUrl: XIcon,
    youtubeUrl: YoutubeIcon,
    discordUrl: DiscordIcon,
  };
</script>

{#if links.length > 0}
  <ul class={cn("flex flex-wrap gap-2", className)}>
    {#each links as link (link.url)}
      {@const Icon = icons[link.field]}
      <li>
        <Button
          {variant}
          size="icon-lg"
          class={cn(variant === "ghost" && "text-muted-foreground")}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Gear Verse on {link.label}"
        >
          <Icon stroke-width="1.75" />
        </Button>
      </li>
    {/each}
  </ul>
{/if}
