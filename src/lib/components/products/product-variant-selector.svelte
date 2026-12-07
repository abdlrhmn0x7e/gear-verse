<script lang="ts">
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { getProductSelection } from "#lib/products/selection.svelte.ts";

  /** One fieldset per option, in the admin's order: photo tiles for the first, buttons for the rest. */
  const selection = getProductSelection();
  const variants = $derived(selection.variants);

  /** The photo of the first variant with `value` for the first option. */
  function thumbnailOf(optionName: string, value: string) {
    return variants.find((v) => v.options[optionName]?.value === value)
      ?.thumbnailUrl;
  }
</script>

{#each selection.options as option, index (option.name)}
  {@const selected = selection.values[index]}
  <fieldset class="flex flex-col gap-3">
    <legend class="mb-3 text-sm">
      <span class="font-medium">{option.name}</span><span
        class="text-muted-foreground"
      >
        {" "}· <span dir="auto">{selected}</span>
      </span>
    </legend>
    {#if index === 0}
      <div class="flex flex-wrap gap-3">
        {#each option.values as value (value)}
          <!-- a fixed width, so a long value wraps under its own tile instead of widening it -->
          <div class="flex w-20 flex-col items-center gap-1.5">
            <button
              type="button"
              aria-pressed={selected === value}
              aria-label={value}
              class="image-well size-16 cursor-pointer overflow-hidden rounded-2xl outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-150 hover:outline-border focus-visible:outline-focus aria-pressed:outline-foreground"
              onclick={() => selection.select(index, value)}
            >
              <ImageWithFallback
                src={thumbnailOf(option.name, value)}
                alt=""
                width={128}
                height={128}
                class="size-full rounded-none border-none bg-transparent"
              />
            </button>
            <!-- dir="auto" keeps a Latin value like "4 Pairs SS" in its own order on the Arabic page -->
            <span
              aria-hidden="true"
              dir="auto"
              class="line-clamp-2 w-full text-center text-xs text-muted-foreground"
            >
              {value}
            </span>
          </div>
        {/each}
      </div>
    {:else}
      <div class="flex flex-wrap gap-2">
        {#each option.values as value (value)}
          <Button
            variant={selected === value ? "selected" : "outline"}
            aria-pressed={selected === value}
            onclick={() => selection.select(index, value)}
          >
            <span dir="auto">{value}</span>
          </Button>
        {/each}
      </div>
    {/if}
  </fieldset>
{/each}
