<script lang="ts">
  import type { Snippet } from "svelte";
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import WhatsappIcon from "~icons/tabler/brand-whatsapp";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import { getLocale, localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  /**
   * The request flow demonstrated as a short WhatsApp exchange beside a one-line form. The form is a plain GET to
   * /request, which opens WhatsApp with the item already typed.
   */

  /** An example request played out, so the steps are shown rather than listed. The quote is illustrative. */
  const CHAT = [
    { fromYou: true, text: m.landing_request_chat_ask, time: "21:04" },
    { fromYou: false, text: m.landing_request_chat_quote, time: "21:11" },
    { fromYou: true, text: m.landing_request_chat_confirm, time: "21:12" },
    // dropped on phones, where four bubbles run to two screens
    {
      fromYou: false,
      text: m.landing_request_chat_done,
      time: "21:13",
      phoneHidden: true,
    },
  ];

  /**
   * Marks the chat once half of it is on screen, so its bubbles play in order the first time someone scrolls to it.
   * The bubbles only start hidden under motion-safe, so reduced motion shows the whole exchange at once.
   */
  function revealOnView(node: HTMLElement) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        node.dataset.shown = "";
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }
</script>

<section
  id="request"
  class="scroll-mt-24 py-12 md:py-16"
  aria-labelledby="request-heading"
>
  <MaxWidthWrapper class="grid items-center gap-10 lg:grid-cols-2 lg:gap-x-16">
    <div class="space-y-8">
      <div class="space-y-4">
        <!-- an Arabic aside for English readers; the Arabic page already says it in the heading -->
        {#if getLocale() === "en"}
          <p
            lang="ar"
            dir="rtl"
            class="w-fit font-medium text-muted-foreground"
          >
            مش لاقي اللي بتدور عليه؟
          </p>
        {/if}
        <h2
          id="request-heading"
          class="text-headline-sm text-balance md:text-headline"
        >
          {m.landing_request_title()}
        </h2>
        <p class="max-w-lg text-body-lg text-pretty text-muted-foreground">
          {m.landing_request_description()}
        </p>
      </div>

      <form
        action={localizeHref("/request")}
        method="get"
        target="_blank"
        class="max-w-lg space-y-3"
      >
        <Label for="request-item">{m.landing_request_label()}</Label>
        <div class="flex flex-col gap-3 sm:flex-row">
          <Input
            id="request-item"
            name="item"
            maxlength={300}
            autocomplete="off"
            placeholder={m.landing_request_placeholder()}
            class="h-12 px-5 sm:flex-1 pointer-coarse:h-12"
          />
          <Button type="submit" size="xl">
            <WhatsappIcon data-icon="inline-start" stroke-width="1.75" />
            {m.landing_request_submit()}
          </Button>
        </div>
        <p class="text-sm text-pretty text-muted-foreground">
          {m.landing_request_note()}
        </p>
      </form>
    </div>

    <figure class="space-y-3">
      <div class="rounded-[2rem] bg-card p-3">
        <div class="flex items-center gap-3 px-3 pt-2 pb-4">
          <span
            class="flex size-10 items-center justify-center rounded-full bg-raised text-sm font-medium"
          >
            GV
          </span>
          <div class="min-w-0">
            <p class="font-medium">Gear Verse</p>
            <p class="flex items-center gap-1 text-sm text-muted-foreground">
              <WhatsappIcon class="size-3.5" />
              {m.nav_whatsapp()}
            </p>
          </div>
        </div>
        <!-- the classes of the legacy Message and Bubble primitives, which only this chat used -->
        <div
          {@attach revealOnView}
          class="group/chat rounded-[1.5rem] bg-background p-4 sm:p-5"
        >
          <div
            role="list"
            aria-label={m.landing_request_chatLabel()}
            class="flex min-w-0 flex-col gap-2"
          >
            {#each CHAT as message, index (message.time)}
              <div
                role="listitem"
                style:transition-delay="{index * 450}ms"
                class={cn(
                  "relative flex w-full min-w-0 flex-col text-sm transition-[opacity,translate,scale] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:translate-y-2 motion-safe:scale-[0.97] motion-safe:opacity-0 motion-safe:group-data-shown/chat:translate-y-0 motion-safe:group-data-shown/chat:scale-100 motion-safe:group-data-shown/chat:opacity-100",
                  message.phoneHidden && "max-sm:hidden",
                  message.fromYou
                    ? "origin-bottom-right items-end rtl:origin-bottom-left"
                    : "origin-bottom-left rtl:origin-bottom-right",
                )}
              >
                <div
                  class={cn(
                    "w-fit max-w-[85%] min-w-0 overflow-hidden rounded-3xl border border-transparent px-4 py-2.5 text-base text-pretty wrap-break-word",
                    message.fromYou
                      ? "rounded-ee-md bg-primary text-primary-foreground"
                      : "rounded-es-md bg-muted",
                  )}
                >
                  <span class="sr-only">
                    {`${message.fromYou ? m.landing_request_you() : "Gear Verse"}: `}
                  </span><ParaglideMessage message={message.text}>
                    {#snippet bdi({ children }: { children?: Snippet })}<bdi>
                        {@render children?.()}
                      </bdi>{/snippet}
                  </ParaglideMessage><span
                    class="ms-3 inline-block translate-y-0.5 text-xs tabular-nums opacity-60"
                    aria-hidden="true"
                  >
                    {message.time}
                  </span>
                </div>
              </div>
            {/each}
          </div>
        </div>
      </div>
      <figcaption class="px-3 text-sm text-muted-foreground">
        {m.landing_request_caption()}
      </figcaption>
    </figure>
  </MaxWidthWrapper>
</section>
