<script lang="ts">
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import Delete02Icon from "~icons/hugeicons/delete-02";
  import Home01Icon from "~icons/hugeicons/home-01";
  import Tag01Icon from "~icons/hugeicons/tag-01";
  import * as AlertDialog from "#lib/components/ui/alert-dialog/index.ts";
  import * as Bubble from "#lib/components/ui/bubble/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Collapsible from "#lib/components/ui/collapsible/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import { NumberInput } from "#lib/components/ui/input/index.ts";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import * as Message from "#lib/components/ui/message/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import * as Sidebar from "#lib/components/ui/sidebar/index.ts";
  import { Slider } from "#lib/components/ui/slider/index.ts";
  import { Switch } from "#lib/components/ui/switch/index.ts";
  import * as Table from "#lib/components/ui/table/index.ts";
  import type { Snippet } from "svelte";

  // the page's own section heading, so these sections read like the rest
  let { heading }: { heading: Snippet<[string]> } = $props();

  const brands = ["Moondrop", "Razer", "Logitech", "Truthear"];
  let brand = $state("");
  let brandOpen = $state(false);
  let quantity = $state<number | null>(2);
  let price = $state<number | null>(1500);
  let range = $state([20, 80]);
  let notify = $state(true);
</script>

<section class="grid gap-6 md:grid-cols-2">
  <div>
    {@render heading("Alert dialog")}
    <AlertDialog.Root>
      <AlertDialog.Trigger>
        {#snippet child({ props })}
          <Button variant="destructive-outline" {...props}>Delete brand</Button>
        {/snippet}
      </AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Header>
          <AlertDialog.Media><Delete02Icon /></AlertDialog.Media>
          <AlertDialog.Title>Delete Moondrop?</AlertDialog.Title>
          <AlertDialog.Description>
            This removes the brand and its logo. It can't be undone.
          </AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
          <AlertDialog.Action variant="destructive">Delete</AlertDialog.Action>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  </div>

  <div>
    {@render heading("Collapsible")}
    <Collapsible.Root class="rounded-2xl border p-3">
      <Collapsible.Trigger
        class="flex w-full items-center justify-between text-sm font-medium"
      >
        Audio
        <ArrowDown01Icon class="size-4" />
      </Collapsible.Trigger>
      <Collapsible.Content class="pt-2 text-sm text-muted-foreground">
        IEMs, DACs and amplifiers.
      </Collapsible.Content>
    </Collapsible.Root>
  </div>

  <div>
    {@render heading("Command")}
    <Popover.Root bind:open={brandOpen}>
      <Popover.Trigger>
        {#snippet child({ props })}
          <Command.Trigger {...props} class="w-64">
            {#if brand}{brand}{:else}<span class="text-muted-foreground">
                Pick a brand
              </span>{/if}
          </Command.Trigger>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content class="w-64 p-0">
        <Command.Root>
          <Command.Input placeholder="Search brands..." />
          <Command.List>
            <Command.Empty>No brand found.</Command.Empty>
            <Command.Group heading="Brands">
              {#each brands as name (name)}
                <Command.Item
                  value={name}
                  data-checked={brand === name}
                  onSelect={() => {
                    brand = name;
                    brandOpen = false;
                  }}
                >
                  {name}
                </Command.Item>
              {/each}
            </Command.Group>
          </Command.List>
          <Command.Footer>
            <Button variant="ghost" size="sm">Add a brand</Button>
          </Command.Footer>
        </Command.Root>
      </Popover.Content>
    </Popover.Root>
  </div>

  <div class="flex flex-col gap-4">
    {@render heading("Switch, slider and number inputs")}
    <div class="flex items-center gap-3">
      <Switch id="notify" bind:checked={notify} />
      <Label for="notify">Notify on new orders</Label>
      <Switch size="sm" aria-label="Small switch" />
    </div>
    <Slider type="multiple" bind:value={range} min={0} max={100} />
    <NumberInput bind:value={quantity} aria-label="Quantity" />
    <InputGroup.Root>
      <InputGroup.NumberInput bind:value={price} step={50} aria-label="Price" />
      <InputGroup.Addon align="inline-end">EGP</InputGroup.Addon>
    </InputGroup.Root>
  </div>

  <div>
    {@render heading("Table")}
    <Table.Root>
      <Table.Header>
        <Table.Row>
          <Table.Head>Brand</Table.Head>
          <Table.Head class="text-end">Products</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {#each brands as name, index (name)}
          <Table.Row>
            <Table.Cell>{name}</Table.Cell>
            <Table.Cell class="text-end tabular-nums">
              {index * 3 + 2}
            </Table.Cell>
          </Table.Row>
        {/each}
      </Table.Body>
    </Table.Root>
  </div>

  <div>
    {@render heading("Message and bubble")}
    <Message.Group>
      <Message.Root align="end">
        <Message.Content>
          <Bubble.Root align="end">
            <Bubble.Content>Do you have the Moondrop Aria?</Bubble.Content>
          </Bubble.Root>
        </Message.Content>
      </Message.Root>
      <Message.Root>
        <Message.Content>
          <Bubble.Root variant="muted">
            <Bubble.Content>
              Yes, in black. We can ship it today.
            </Bubble.Content>
          </Bubble.Root>
        </Message.Content>
      </Message.Root>
    </Message.Group>
  </div>

  <div class="md:col-span-2">
    {@render heading("Sidebar")}
    <Sidebar.Provider class="min-h-0 overflow-hidden rounded-2xl border">
      <Sidebar.Root collapsible="none" class="border-e">
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Catalog</Sidebar.GroupLabel>
            <Sidebar.GroupContent>
              <Sidebar.Menu>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#sidebar" isActive>
                    <Home01Icon stroke-width="1.75" /><span>Dashboard</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#sidebar">
                    <Tag01Icon stroke-width="1.75" /><span>Products</span>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              </Sidebar.Menu>
            </Sidebar.GroupContent>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar.Root>
      <div class="flex flex-1 items-start gap-2 p-4 text-sm">
        <Sidebar.Trigger />
        <span class="pt-1.5 text-muted-foreground">Page content</span>
      </div>
    </Sidebar.Provider>
  </div>
</section>
