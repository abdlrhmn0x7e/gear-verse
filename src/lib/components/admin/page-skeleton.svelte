<script lang="ts">
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
</script>

<!-- a page on its way, in PageLayout's shape (header, toolbar, the first rows of a list), so the real page lands where
     this one stood -->
<div class="flex min-h-0 flex-1 flex-col" aria-busy="true">
  <span class="sr-only" role="status">Loading</span>

  <div class="flex h-[58px] shrink-0 items-center gap-2 border-b px-4">
    <Skeleton class="-ms-1.5 size-[30px] rounded-full" />
    <Skeleton class="h-4 w-24" />
    <Skeleton class="ms-auto h-[30px] w-[30px] rounded-full sm:w-28" />
  </div>

  <div class="flex min-h-[54px] shrink-0 items-center gap-2 px-4 py-2">
    <Skeleton class="h-[30px] w-full rounded-full sm:w-72" />
    <Skeleton class="hidden h-[30px] w-28 rounded-full sm:block" />
  </div>

  <div class="flex min-h-0 flex-1 flex-col overflow-hidden">
    <div class="flex h-[38px] shrink-0 items-center gap-6 border-y px-3">
      <Skeleton class="h-3 w-14 shrink-0" />
      <div class="w-full"><Skeleton class="h-3 w-16" /></div>
      <Skeleton class="hidden h-3 w-24 shrink-0 sm:block" />
      <Skeleton class="hidden h-3 w-20 shrink-0 sm:block" />
    </div>
    {#each { length: 10 }, row (row)}
      <div class="flex h-[42px] shrink-0 items-center gap-6 border-b px-3">
        <Skeleton class="h-3.5 w-14 shrink-0" />
        <div class="flex w-full min-w-0 items-center gap-3">
          <Skeleton class="size-7 shrink-0 rounded-md" />
          <Skeleton class="h-3.5 w-2/5" />
        </div>
        <Skeleton class="hidden h-3.5 w-24 shrink-0 sm:block" />
        <Skeleton class="hidden h-5 w-20 shrink-0 rounded-full sm:block" />
      </div>
    {/each}
  </div>
</div>
