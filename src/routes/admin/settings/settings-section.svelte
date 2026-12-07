<script lang="ts">
  import type { Snippet } from "svelte";
  import * as Card from "#lib/components/ui/card/index.ts";

  /** A settings group: its heading on the left, its fields in a card on the right. */
  let {
    title,
    description,
    children,
  }: { title: string; description: string; children: Snippet } = $props();
</script>

<section
  class="grid gap-x-10 gap-y-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]"
>
  <div class="flex flex-col gap-1 md:pt-6">
    <h2 class="text-base font-medium">{title}</h2>
    <p class="text-sm text-pretty text-muted-foreground">{description}</p>
  </div>
  <Card.Root>
    <Card.Content>{@render children()}</Card.Content>
  </Card.Root>
</section>
