<script lang="ts">
  import InfoPage from "#lib/components/info-page.svelte";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<InfoPage meta={data.meta} title={m.info_about_title()}>
  <p>{m.info_about_description()}</p>
  <h2>{m.info_about_pick()}</h2>
  <p>{m.info_about_selection()}</p>
  <p><a href={localizeHref("/guides")}>{m.footer_guides()}</a></p>
  <h2>{m.info_about_help()}</h2>
  <p>{m.info_about_request()}</p>
  <p><a href={localizeHref("/#request")}>{m.footer_requestItem()}</a></p>
</InfoPage>
