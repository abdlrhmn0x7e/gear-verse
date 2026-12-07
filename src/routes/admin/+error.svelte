<script lang="ts">
  import FileNotFoundIcon from "~icons/hugeicons/file-not-found";
  import { page } from "$app/state";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";

  const notFound = $derived(page.status === 404);
</script>

<PageLayout title={notFound ? "Page not found" : "Something went wrong"}>
  <Empty.Root class="flex-1">
    <Empty.Header>
      <Empty.Media variant="icon"><FileNotFoundIcon /></Empty.Media>
      <Empty.Title>
        {notFound ? "There's no admin page here" : "This page failed to load"}
      </Empty.Title>
      <Empty.Description>
        {notFound
          ? "Check the address, or pick a page from the navigation."
          : (page.error?.message ?? "Try again in a moment.")}
      </Empty.Description>
    </Empty.Header>
    <Empty.Content>
      <Button href="/admin" variant="outline">Go to the dashboard</Button>
    </Empty.Content>
  </Empty.Root>
</PageLayout>
