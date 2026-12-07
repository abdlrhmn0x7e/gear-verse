<script lang="ts">
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
</script>

<div class="flex flex-col gap-4" aria-hidden="true">
  <Skeleton class="aspect-square rounded-3xl" />
  <div class="flex flex-col gap-2 px-1">
    <Skeleton class="h-4 w-1/3" />
    <Skeleton class="h-5 w-4/5" />
    <Skeleton class="h-5 w-1/3" />
  </div>
</div>
