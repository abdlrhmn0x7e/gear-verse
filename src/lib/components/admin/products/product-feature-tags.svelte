<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { tick } from "svelte";
  import type { ProductFormValues } from "#lib/admin/products/product-form.ts";
  import type { ZodForm } from "#lib/admin/products/zod-form.svelte.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Card from "#lib/components/ui/card/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import {
    FEATURE_TAG_MAX_LENGTH,
    MAX_FEATURE_TAGS,
  } from "#lib/schemas/entities/product.ts";
  import type { z } from "zod";

  /** The short English and Arabic labels on the product's card. */
  let {
    form,
  }: { form: ZodForm<ProductFormValues, z.ZodType<unknown, ProductFormValues>> } =
    $props();

  const tags = $derived(form.values.featureTags);

  async function add() {
    tags.push({ en: "", ar: "" });
    await tick();
    document.getElementById(`feature-tag-${tags.length - 1}-en`)?.focus();
  }
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>
      Feature tags
      <span class="text-sm text-muted-foreground">(optional)</span>
    </Card.Title>
    <Card.Description>
      Add up to {MAX_FEATURE_TAGS} labels to the product card, such as "USB-C DAC
      Included". Each label can have up to {FEATURE_TAG_MAX_LENGTH} characters.
      Leave Arabic blank to use the English label in both languages.
    </Card.Description>
  </Card.Header>
  <Card.Content class="space-y-4">
    {#each tags as tag, index (index)}
      {@const enError = form.error(`featureTags.${index}.en`)}
      {@const arError = form.error(`featureTags.${index}.ar`)}
      <div class="flex items-start gap-2">
        <div class="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
          <Field.Field class="gap-2" data-invalid={!!enError}>
            <Input
              id="feature-tag-{index}-en"
              aria-label="Tag {index + 1} in English"
              placeholder="English label"
              aria-invalid={!!enError}
              bind:value={tag.en}
            />
            <Field.Error errors={[{ message: enError }]} />
          </Field.Field>
          <Field.Field class="gap-2" data-invalid={!!arError}>
            <Input
              dir="rtl"
              lang="ar"
              aria-label="Tag {index + 1} in Arabic"
              placeholder="الاسم بالعربي"
              aria-invalid={!!arError}
              bind:value={tag.ar}
            />
            <Field.Error errors={[{ message: arError }]} />
          </Field.Field>
        </div>
        <Button
          type="button"
          variant="destructive-ghost"
          size="icon"
          aria-label="Remove tag {index + 1}"
          onclick={() => tags.splice(index, 1)}
        >
          <Trash2Icon />
        </Button>
      </div>
    {/each}

    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={tags.length >= MAX_FEATURE_TAGS}
      onclick={add}
    >
      <PlusIcon data-icon="inline-start" />
      Add tag
    </Button>
  </Card.Content>
</Card.Root>
