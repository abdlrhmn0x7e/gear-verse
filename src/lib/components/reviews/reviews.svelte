<script lang="ts" module>
  import type { FeaturedReview } from "#lib/featured-reviews.ts";
  import type { RouterOutput } from "#lib/trpc.ts";

  export type Review =
    RouterOutput["public"]["reviews"]["queries"]["findAll"][number];

  // Arabic keeps Western digits, as format-currency does; Cairo time, so the server and the browser print one date
  const DATE_FORMATS = {
    en: new Intl.DateTimeFormat("en", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Cairo",
    }),
    ar: new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Cairo",
    }),
  };

  // a snap row on phones so the next card peeks (like the home hero), three columns from tablets up
  const cardRowClass =
    "no-scrollbar -mx-6 -my-2 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 py-2 [contain:paint] md:m-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:p-0 md:[contain:none]";
  const cardClass =
    "flex min-h-72 w-[80vw] shrink-0 snap-start flex-col gap-6 rounded-3xl bg-card p-6 md:w-auto md:p-8";

  /** The visitor's user id from Better Auth's session endpoint, or null without a session. */
  async function fetchUserId() {
    const response = await fetch("/api/auth/get-session");
    if (!response.ok) return null;
    const session = (await response.json()) as { user?: { id: string } } | null;
    return session?.user ? Number(session.user.id) : null;
  }
</script>

<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import { onMount, type Snippet } from "svelte";
  import CircleCheckBigIcon from "~icons/lucide/circle-check-big";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import { trpc } from "#lib/trpc.ts";
  import AddReview from "./add-review.svelte";
  import DeleteReview from "./delete-review.svelte";
  import EditReview from "./edit-reviews.svelte";
  import StarRating from "./star-rating.svelte";

  /**
   * The product's reviews, rendered on the server the same for every visitor. Who is looking, and so the edit, delete
   * and write controls, is read in the browser after hydration.
   */
  let {
    productId,
    reviews: serverReviews,
    otherReviews,
    signInButton,
  }: {
    productId: number;
    reviews: Review[];
    /** reviews of other gear, shown while this product has none, with the reviewer's name already shortened */
    otherReviews: FeaturedReview[];
    /** the "Sign in" control for a visitor without a session, given its label; without it, the label signs them in anonymously */
    signInButton?: Snippet<[label: Snippet]>;
  } = $props();

  const dateFormat = DATE_FORMATS[getLocale()];

  // after a write, the list comes from tRPC: the server's cached copy can lag a minute behind in other data centers
  let fetchedReviews = $state<Review[]>();
  const reviews = $derived(fetchedReviews ?? serverReviews);
  const average = $derived(
    reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length,
  );

  /** undefined until the session is read */
  let userId = $state<number | null>();
  const userHasReviewed = $derived(
    reviews.some((review) => review.user?.id === userId),
  );

  onMount(async () => {
    userId = await fetchUserId().catch(() => null);
  });

  async function refresh() {
    fetchedReviews = await trpc.public.reviews.queries.findAll.query({
      productId,
    });
    // a first review signs a visitor in anonymously
    userId ??= await fetchUserId().catch(() => null);
  }

  async function signInAnonymously() {
    const { authClient } = await import("#lib/auth-client.ts");
    await authClient.signIn.anonymous();
    userId = await fetchUserId().catch(() => null);
  }
</script>

<section
  aria-labelledby="reviews-heading"
  class="flex flex-col gap-10 md:gap-12"
>
  <div class="flex flex-col items-center gap-3 text-center">
    <h2 id="reviews-heading" class="text-headline-sm text-balance">
      {m.products_reviews_heading()}
    </h2>
    {#if reviews.length > 0}
      <div class="flex items-center gap-3">
        <span class="text-title tabular-nums">{average.toFixed(1)}</span>
        <StarRating rating={Math.round(average)} />
        <span class="text-sm text-muted-foreground">
          {m.products_reviews_count({ count: reviews.length })}
        </span>
      </div>
    {:else}
      <p class="text-pretty text-muted-foreground">
        {otherReviews.length > 0
          ? m.products_reviews_noneWithOthers()
          : m.products_reviews_none()}
      </p>
    {/if}
  </div>

  {#if reviews.length > 0}
    <ul class={cardRowClass}>
      {#each reviews as review (review.id)}
        <li class={cardClass}>
          <div class="flex items-center justify-between gap-2">
            <StarRating rating={review.rating} size="sm" />
            {#if userId != null && review.user?.id === userId}
              <div class="-my-2 -me-2 flex items-center">
                <EditReview {review} onChange={refresh} />
                <DeleteReview id={review.id} onChange={refresh} />
              </div>
            {/if}
          </div>

          <blockquote
            dir="auto"
            class="text-body-lg leading-relaxed text-pretty text-muted-foreground"
          >
            {review.comment}
          </blockquote>

          <div class="mt-auto flex flex-col gap-1.5">
            <p class="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
              {review.user?.name}
              {#if review.user?.verifiedPurchaser}
                <Badge variant="success">
                  <CircleCheckBigIcon />
                  {m.products_reviews_verified()}
                </Badge>
              {/if}
            </p>
            <time
              datetime={new Date(review.createdAt).toISOString()}
              class="text-sm text-muted-foreground"
            >
              {dateFormat.format(review.createdAt)}
            </time>
          </div>
        </li>
      {/each}
    </ul>
  {:else if otherReviews.length > 0}
    <ul class={cardRowClass}>
      {#each otherReviews as review (review.id)}
        <li class={cardClass}>
          <StarRating rating={review.rating} size="sm" />
          <blockquote
            dir="auto"
            class="text-body-lg leading-relaxed text-pretty text-muted-foreground"
          >
            {review.comment}
          </blockquote>
          <p class="mt-auto font-medium">
            {review.name}
            <span class="font-normal text-muted-foreground">
              <ParaglideMessage
                message={m.products_reviews_onProduct}
                inputs={{ title: review.product.title }}
              >
                {#snippet link({ children })}
                  <a
                    href={localizeHref(`/products/${review.product.slug}`)}
                    class="text-foreground underline decoration-from-font underline-offset-4"
                  >
                    <bdi>{@render children?.()}</bdi>
                  </a>
                {/snippet}
              </ParaglideMessage>
            </span>
          </p>
        </li>
      {/each}
    </ul>
  {/if}

  <!-- as in legacy: the server, and a visitor without a session, get the sign-in prompt; anyone with a session, an
       anonymous one included, gets the button until they have reviewed -->
  {#if userId == null}
    <p class="self-center text-sm text-muted-foreground">
      <ParaglideMessage message={m.products_reviews_signInPrompt}>
        {#snippet signIn({ children })}
          {#if signInButton && children}
            {@render signInButton(children)}
          {:else}
            <Button
              variant="link"
              class="h-auto border-0 p-0 align-baseline text-foreground underline"
              onclick={signInAnonymously}
            >
              {@render children?.()}
            </Button>
          {/if}
        {/snippet}
      </ParaglideMessage>
    </p>
  {:else if !userHasReviewed}
    <div class="self-center">
      <AddReview {productId} onChange={refresh} />
    </div>
  {/if}
</section>
