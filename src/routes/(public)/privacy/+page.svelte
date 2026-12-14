<script lang="ts">
  import InfoPage from "#lib/components/info-page.svelte";
  import { STORE_EMAIL } from "#lib/seo/site.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<InfoPage meta={data.meta} title={m.info_privacy_title()}>
  <h2>{m.info_privacy_visit()}</h2>
  <p>{m.info_privacy_session()}</p>
  <h2>{m.info_privacy_orders()}</h2>
  <p>{m.info_privacy_orderData()}</p>
  <p>{m.info_privacy_location()}</p>
  <h2>{m.info_privacy_reviews()}</h2>
  <p>{m.checkout_emailSharing()}</p>
  <p>{m.info_privacy_public()}</p>
  <h2>{m.info_privacy_contact()}</h2>
  <p>{m.info_privacy_requests()}</p>
  <p><a href={`mailto:${STORE_EMAIL}`} dir="ltr">{STORE_EMAIL}</a></p>
</InfoPage>
