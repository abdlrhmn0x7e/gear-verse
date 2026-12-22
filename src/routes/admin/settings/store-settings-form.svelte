<script lang="ts">
  import IconBrandDiscord from "~icons/tabler/brand-discord";
  import IconBrandFacebook from "~icons/tabler/brand-facebook";
  import IconBrandGoogle from "~icons/tabler/brand-google";
  import IconBrandInstagram from "~icons/tabler/brand-instagram";
  import IconBrandTiktok from "~icons/tabler/brand-tiktok";
  import IconBrandWhatsapp from "~icons/tabler/brand-whatsapp";
  import IconBrandX from "~icons/tabler/brand-x";
  import IconBrandYoutube from "~icons/tabler/brand-youtube";
  import ArrowUpRightIcon from "~icons/lucide/arrow-up-right";
  import DatabaseIcon from "~icons/lucide/database";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { untrack } from "svelte";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import SaveBar from "#lib/components/admin/save-bar.svelte";
  import * as Alert from "#lib/components/ui/alert/index.ts";
  import * as Form from "#lib/components/ui/form/index.ts";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import * as Tabs from "#lib/components/ui/tabs/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { Icon } from "#lib/icons-map.ts";
  import {
    orderMessageVariantLabels,
    orderMessageGroups,
    orderMessagePlaceholders,
    orderMessageSampleValues,
    renderOrderMessage,
  } from "#lib/order-message.ts";
  import {
    renderReviewMessage,
    reviewMessagePlaceholders,
  } from "#lib/reviews/review-message.ts";
  import {
    socialHosts,
    updateStoreSettingsInputSchema,
    whatsappNumberSchema,
    type SocialField,
    type UpdateStoreSettingsInput,
  } from "#lib/schemas/entities/store-settings.ts";
  import { trpc } from "#lib/trpc.ts";
  import { whatsAppLink } from "#lib/whatsapp.ts";
  import MessageTemplateEditor from "./message-template-editor.svelte";
  import SettingsSection from "./settings-section.svelte";
  import { toFormValues, type Settings } from "./settings.ts";

  let { settings }: { settings: Settings } = $props();

  const socialFields: { name: SocialField; icon: Icon; placeholder: string }[] =
    [
      {
        name: "instagramUrl",
        icon: IconBrandInstagram,
        placeholder: "instagram.com/gearverse",
      },
      {
        name: "facebookUrl",
        icon: IconBrandFacebook,
        placeholder: "facebook.com/gearverse",
      },
      {
        name: "tiktokUrl",
        icon: IconBrandTiktok,
        placeholder: "tiktok.com/@gearverse",
      },
      {
        name: "discordUrl",
        icon: IconBrandDiscord,
        placeholder: "discord.gg/gearverse",
      },
      { name: "xUrl", icon: IconBrandX, placeholder: "x.com/gearverse" },
      {
        name: "youtubeUrl",
        icon: IconBrandYoutube,
        placeholder: "youtube.com/@gearverse",
      },
    ];

  const reviewMessageLanguages = [
    { locale: "ar", label: "Arabic" },
    { locale: "en", label: "English" },
  ] as const;

  const formId = "store-settings-form";
  const schema = zod4(updateStoreSettingsInputSchema);
  // what the inputs went back to after the last save; the save bar shows while they differ
  let saved = $state(untrack(() => toFormValues(settings)));

  const queryClient = useQueryClient();
  const save = createMutation(() => ({
    mutationFn: (values: UpdateStoreSettingsInput) =>
      trpc.admin.settings.mutations.update.mutate(values),
    onSuccess: (stored) => {
      // Order rows and the dashboard queue include the rendered WhatsApp text.
      for (const router of ["orders", "dashboard"]) {
        void queryClient.invalidateQueries({ queryKey: ["admin", router] });
      }
      void queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      saved = toFormValues(stored);
      form.reset({ data: saved, newState: saved });
      toast.success("Store settings saved");
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't save the store settings"),
  }));

  const form = superForm(
    defaults(
      untrack(() => toFormValues(settings)),
      schema,
    ),
    {
      SPA: true,
      id: formId,
      dataType: "json",
      validators: schema,
      resetForm: false,
      onUpdate: ({ form, cancel }) => {
        if (!form.valid) return;
        // form.data is the parsed input (E.164 number, full links, null for empty), as legacy's zodResolver gave
        save.mutate(form.data as UpdateStoreSettingsInput);
        // keep the inputs as typed; the saved values come back from the server
        cancel();
      },
    },
  );
  const { form: values, errors, enhance } = form;

  const dirty = $derived(JSON.stringify($values) !== JSON.stringify(saved));

  const whatsappLink = $derived.by(() => {
    const parsed = whatsappNumberSchema.safeParse($values.whatsappNumber);
    return parsed.success && parsed.data ? whatsAppLink(parsed.data) : null;
  });

  // the number input holds a number; an emptied box is NaN, which zod reports as "Enter a number"
  const threshold = {
    get value() {
      return Number.isNaN($values.lowStockThreshold)
        ? ""
        : $values.lowStockThreshold;
    },
    set value(next: number | string | null | undefined) {
      $values.lowStockThreshold = typeof next === "number" ? next : Number.NaN;
    },
  };
</script>

<!-- zod gives the messages, and a link may be typed without https://. `contents`: the sections lay out in the page's
     column, so the save bar, ordered last, sticks to the bottom of the whole page and not to the end of this form. -->
<form id={formId} method="POST" novalidate use:enhance class="contents">
  {#if !settings.ready}
    <Alert.Root>
      <DatabaseIcon />
      <Alert.Title>Settings can't be saved yet</Alert.Title>
      <Alert.Description>
        The store_settings table hasn't been created in the database. Until it
        is, the store uses these defaults.
      </Alert.Description>
    </Alert.Root>
  {/if}

  <SettingsSection title="Contact" description="How customers reach the store.">
    <Form.Field {form} name="whatsappNumber" class="max-w-md">
      <Form.Control>
        {#snippet children({ props })}
          <Form.Label>WhatsApp number</Form.Label>
          <InputGroup.Root>
            <InputGroup.Addon>
              <IconBrandWhatsapp aria-hidden="true" stroke-width="1.75" />
            </InputGroup.Addon>
            <InputGroup.Input
              {...props}
              bind:value={$values.whatsappNumber}
              type="tel"
              inputmode="tel"
              autocomplete="off"
              placeholder="+20 101 234 5678"
              class="tabular-nums focus-visible:outline-none"
            />
          </InputGroup.Root>
        {/snippet}
      </Form.Control>
      <Form.Description>
        The main contact shown across the store. Egyptian mobiles can start with
        01.
      </Form.Description>
      <Form.FieldErrors />
      {#if whatsappLink}
        <a
          href={whatsappLink}
          target="_blank"
          rel="noreferrer"
          class="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground tabular-nums underline-offset-4 hover:text-foreground hover:underline"
        >
          Chats open at {whatsappLink.replace("https://", "")}
          <ArrowUpRightIcon class="size-3.5" aria-hidden="true" />
        </a>
      {/if}
    </Form.Field>
  </SettingsSection>

  <SettingsSection
    title="Social links"
    description="Profiles linked from the store. Leave a field empty to hide it."
  >
    <div class="grid gap-x-4 gap-y-5 lg:grid-cols-2">
      {#each socialFields as social (social.name)}
        <!-- an error under one field must not stretch its row neighbour -->
        <Form.Field {form} name={social.name} class="self-start">
          <Form.Control>
            {#snippet children({ props })}
              <Form.Label>{socialHosts[social.name].label}</Form.Label>
              <InputGroup.Root>
                <InputGroup.Addon>
                  <social.icon aria-hidden="true" stroke-width="1.75" />
                </InputGroup.Addon>
                <InputGroup.Input
                  {...props}
                  bind:value={$values[social.name]}
                  inputmode="url"
                  autocomplete="off"
                  spellcheck={false}
                  placeholder={social.placeholder}
                  class="focus-visible:outline-none"
                />
              </InputGroup.Root>
            {/snippet}
          </Form.Control>
          <Form.FieldErrors />
        </Form.Field>
      {/each}
    </div>
  </SettingsSection>

  <SettingsSection
    title="Google reviews"
    description="Buyers see an optional “Also review us on Google” button after they review a product."
  >
    <Form.Field {form} name="googleReviewUrl" class="max-w-md">
      <Form.Control>
        {#snippet children({ props })}
          <Form.Label>Review link</Form.Label>
          <InputGroup.Root>
            <InputGroup.Addon>
              <IconBrandGoogle aria-hidden="true" stroke-width="1.75" />
            </InputGroup.Addon>
            <InputGroup.Input
              {...props}
              bind:value={$values.googleReviewUrl}
              inputmode="url"
              autocomplete="off"
              spellcheck={false}
              placeholder="g.page/r/…/review"
              class="focus-visible:outline-none"
            />
          </InputGroup.Root>
        {/snippet}
      </Form.Control>
      <Form.Description>
        In your Google Business Profile, choose “Ask for reviews” and copy the
        link. Leave it empty to hide the button.
      </Form.Description>
      <Form.FieldErrors />
    </Form.Field>
  </SettingsSection>

  <SettingsSection
    title="Inventory"
    description="Stock levels that need your attention."
  >
    <Form.Field {form} name="lowStockThreshold" class="max-w-xs">
      <Form.Control>
        {#snippet children({ props })}
          <Form.Label>Low-stock threshold</Form.Label>
          <InputGroup.Root>
            <InputGroup.Input
              {...props}
              bind:value={threshold.value}
              type="number"
              inputmode="numeric"
              min={0}
              max={999}
              step={1}
              class="tabular-nums focus-visible:outline-none"
            />
            <InputGroup.Addon align="inline-end">
              <InputGroup.Text>units or fewer</InputGroup.Text>
            </InputGroup.Addon>
          </InputGroup.Root>
        {/snippet}
      </Form.Control>
      <Form.Description>
        Used by the dashboard's low-stock list.
      </Form.Description>
      <Form.FieldErrors />
    </Form.Field>
  </SettingsSection>

  <SettingsSection
    title="Order emails"
    description="Who hears about each order placed on the store."
  >
    <Form.Field {form} name="orderNotificationEmails" class="max-w-md">
      <Form.Control>
        {#snippet children({ props })}
          <Form.Label>Send to</Form.Label>
          <Textarea
            {...props}
            bind:value={$values.orderNotificationEmails}
            rows={3}
            inputmode="email"
            autocomplete="off"
            autocapitalize="none"
            spellcheck={false}
            placeholder={"orders@example.com\nowner@example.com"}
          />
        {/snippet}
      </Form.Control>
      <Form.Description>
        One address per line. Leave it empty to send no emails.
      </Form.Description>
      <Form.FieldErrors />
    </Form.Field>
  </SettingsSection>

  <SettingsSection
    title="WhatsApp messages"
    description="What the dashboard's WhatsApp button types in to confirm an order. Each kind of order has its own message."
  >
    <Tabs.Root value={orderMessageGroups[0].variants[0]} class="gap-3">
      <Tabs.List
        aria-label="Payment method"
        class="w-full group-data-horizontal/tabs:h-auto sm:w-fit"
      >
        {#each orderMessageGroups as group (group.label)}
          <Tabs.Trigger
            value={group.variants[0]}
            class="h-auto min-h-8 whitespace-normal sm:flex-none"
          >
            {group.label}
          </Tabs.Trigger>
        {/each}
      </Tabs.List>
      {#each orderMessageGroups as group (group.label)}
        <Tabs.Content value={group.variants[0]}>
          <Tabs.Root value={group.variants[0]} class="gap-3">
            <Tabs.List
              aria-label="Stock availability"
              variant="line"
              class="w-full group-data-horizontal/tabs:h-auto sm:w-fit"
            >
              {#each group.variants as variant (variant)}
                <Tabs.Trigger
                  value={variant}
                  class="h-auto min-h-8 px-2 whitespace-normal sm:flex-none"
                >
                  {orderMessageVariantLabels[variant].label}
                </Tabs.Trigger>
              {/each}
            </Tabs.List>
            {#each group.variants as variant (variant)}
              <Tabs.Content value={variant}>
                <Form.Field {form} name={`orderMessageTemplates.${variant}`}>
                  <Form.Description>
                    {orderMessageVariantLabels[variant].description}
                  </Form.Description>
                  <MessageTemplateEditor
                    value={$values.orderMessageTemplates[variant]}
                    placeholders={orderMessagePlaceholders}
                    preview={renderOrderMessage(
                      $values.orderMessageTemplates[variant],
                      orderMessageSampleValues(variant),
                    )}
                    onChange={(text: string) =>
                      ($values.orderMessageTemplates[variant] = text)}
                    label={`${group.label}, ${orderMessageVariantLabels[variant].label} message`}
                    invalid={!!$errors.orderMessageTemplates?.[variant]}
                  />
                  <Form.FieldErrors />
                </Form.Field>
              </Tabs.Content>
            {/each}
          </Tabs.Root>
        </Tabs.Content>
      {/each}
    </Tabs.Root>
  </SettingsSection>

  <SettingsSection
    title="Review message"
    description="What the WhatsApp button types in to ask a customer for a review, in the language you pick when you send it."
  >
    <Tabs.Root value="ar" class="gap-3">
      <Tabs.List aria-label="Message language" class="w-full sm:w-fit">
        {#each reviewMessageLanguages as { locale, label } (locale)}
          <Tabs.Trigger value={locale} class="sm:flex-none">
            {label}
          </Tabs.Trigger>
        {/each}
      </Tabs.List>
      {#each reviewMessageLanguages as { locale, label } (locale)}
        <Tabs.Content value={locale}>
          <Form.Field {form} name={`reviewMessageTemplates.${locale}`}>
            <Form.Description>
              “Review links” becomes the products and their links.
            </Form.Description>
            <MessageTemplateEditor
              value={$values.reviewMessageTemplates[locale]}
              placeholders={reviewMessagePlaceholders}
              preview={renderReviewMessage(
                $values.reviewMessageTemplates[locale],
                [
                  {
                    titles: ["Moondrop Chu II"],
                    url: `https://gearverse-eg.com/${locale === "ar" ? "ar/" : ""}review/…`,
                  },
                ],
              )}
              onChange={(text: string) =>
                ($values.reviewMessageTemplates[locale] = text)}
              label={`${label} review message`}
              invalid={!!$errors.reviewMessageTemplates?.[locale]}
            />
            <Form.FieldErrors />
          </Form.Field>
        </Tabs.Content>
      {/each}
    </Tabs.Root>
  </SettingsSection>

  <SaveBar
    form={formId}
    visible={dirty || save.isPending}
    saving={save.isPending}
    canSave={settings.ready}
    onDiscard={() => form.reset({ data: saved, newState: saved })}
    class="order-last"
  />
</form>
