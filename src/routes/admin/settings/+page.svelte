<script lang="ts">
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import ConnectAiCard from "./connect-ai-card.svelte";
  import StoreSettingsForm from "./store-settings-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageLayout
  title="Store settings"
  description="Contact details and social links shown on the store, who gets order emails, and the WhatsApp order messages."
>
  <div class="flex flex-col gap-10">
    <StoreSettingsForm settings={data.settings} />
    <ConnectAiCard />
  </div>
</PageLayout>
