<script lang="ts">
  import { mode, setMode } from "mode-watcher";
  import { superForm, defaults } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import { z } from "zod";
  import Alert02Icon from "~icons/hugeicons/alert-02";
  import InboxIcon from "~icons/hugeicons/inbox";
  import Search01Icon from "~icons/hugeicons/search-01";
  import Moon02Icon from "~icons/hugeicons/moon-02";
  import Sun03Icon from "~icons/hugeicons/sun-03";
  import StoreImage from "#lib/components/store-image.svelte";
  import * as Accordion from "#lib/components/ui/accordion/index.ts";
  import * as Alert from "#lib/components/ui/alert/index.ts";
  import { AspectRatio } from "#lib/components/ui/aspect-ratio/index.ts";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import * as Breadcrumb from "#lib/components/ui/breadcrumb/index.ts";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.ts";
  import * as Card from "#lib/components/ui/card/index.ts";
  import * as Carousel from "#lib/components/ui/carousel/index.ts";
  import { Checkbox } from "#lib/components/ui/checkbox/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import * as DrawerDialog from "#lib/components/ui/drawer-dialog/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import * as InputOTP from "#lib/components/ui/input-otp/index.ts";
  import * as Item from "#lib/components/ui/item/index.ts";
  import * as Kbd from "#lib/components/ui/kbd/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import * as NavigationMenu from "#lib/components/ui/navigation-menu/index.ts";
  import * as Pagination from "#lib/components/ui/pagination/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import * as RadioGroup from "#lib/components/ui/radio-group/index.ts";
  import { Rating } from "#lib/components/ui/rating/index.ts";
  import { ScrollArea } from "#lib/components/ui/scroll-area/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import { Separator } from "#lib/components/ui/separator/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import * as Tabs from "#lib/components/ui/tabs/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import AdminPrimitives from "./admin-primitives.svelte";

  const ar = getLocale() === "ar";
  const image =
    "https://gearverse.s3.eu-north-1.amazonaws.com/cmvo25osd000035775noe221s";

  const schema = z.object({ email: z.email() });
  const form = superForm(defaults(zod4(schema)), {
    SPA: true,
    validators: zod4(schema),
  });
  const { form: formData, enhance } = form;

  let fruit = $state("");
  let rating = $state(3.5);
</script>

<svelte:head>
  <title>Design system</title>
  <meta name="robots" content="noindex" />
</svelte:head>

{#snippet section(title: string)}
  <h2
    class="mb-3 font-mono text-xs tracking-widest text-muted-foreground uppercase"
  >
    {title}
  </h2>
{/snippet}

<main class="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 py-10">
  <header class="flex flex-wrap items-center justify-between gap-4">
    <h1 class="text-headline font-semibold">Design system</h1>
    <div class="flex items-center gap-2">
      <Button variant="outline" size="sm" href={ar ? "/dev/ui" : "/ar/dev/ui"}>
        {ar ? "English" : "العربية"}
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Toggle theme"
        onclick={() => setMode(mode.current === "dark" ? "light" : "dark")}
      >
        <Sun03Icon class="dark:hidden" />
        <Moon02Icon class="hidden dark:block" />
      </Button>
    </div>
  </header>

  <section>
    {@render section("Button")}
    <div class="flex flex-wrap items-center gap-2">
      {#each ["default", "selected", "outline", "secondary", "ghost", "destructive", "destructive-outline", "destructive-ghost", "link"] as const as variant (variant)}
        <Button {variant}>{variant}</Button>
      {/each}
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      {#each ["xs", "sm", "default", "lg", "xl"] as const as size (size)}
        <Button {size} variant="outline">{size}</Button>
      {/each}
      {#each ["icon-xs", "icon-sm", "icon", "icon-lg"] as const as size (size)}
        <Button {size} variant="outline" aria-label="Search">
          <Search01Icon stroke-width="2" />
        </Button>
      {/each}
      <Button disabled>Disabled</Button>
    </div>
  </section>

  <section>
    {@render section("Badge")}
    <div class="flex flex-wrap gap-2">
      {#each ["default", "brand", "secondary", "destructive", "outline", "ghost", "link", "info", "success", "warning", "error"] as const as variant (variant)}
        <Badge {variant}>{variant}</Badge>
      {/each}
    </div>
  </section>

  <section class="grid gap-6 md:grid-cols-2">
    <div>
      {@render section("Card")}
      <Card.Root>
        <Card.Header>
          <Card.Title>Truthear Hexa</Card.Title>
          <Card.Description>1DD + 3BA hybrid in-ear monitors</Card.Description>
          <Card.Action><Badge variant="success">In stock</Badge></Card.Action>
        </Card.Header>
        <Card.Content>Ships in one to two days across Egypt.</Card.Content>
        <Card.Footer class="gap-2">
          <Button>Add to cart</Button><Button variant="ghost">Save</Button>
        </Card.Footer>
      </Card.Root>
    </div>
    <div class="flex flex-col gap-3">
      {@render section("Alert")}
      <Alert.Root>
        <Alert02Icon />
        <Alert.Title>Heads up</Alert.Title>
        <Alert.Description>
          Orders placed after 6 pm ship the next day.
        </Alert.Description>
      </Alert.Root>
      <Alert.Root variant="destructive">
        <Alert02Icon />
        <Alert.Title>Payment failed</Alert.Title>
        <Alert.Description>
          Try another card or pay on delivery.
        </Alert.Description>
      </Alert.Root>
    </div>
  </section>

  <section class="grid gap-6 md:grid-cols-2">
    <div>
      {@render section("Field, input, textarea, input group")}
      <Field.Group>
        <Field.Field>
          <Field.Label for="name">Name</Field.Label>
          <Input id="name" placeholder="Your name" />
          <Field.Description>As it appears on your ID.</Field.Description>
        </Field.Field>
        <Field.Field data-invalid="true">
          <Field.Label for="phone">Phone</Field.Label>
          <Input id="phone" aria-invalid="true" value="012" />
          <Field.Error errors={[{ message: "Enter an 11-digit number" }]} />
        </Field.Field>
        <Field.Field>
          <Field.Label for="notes">Notes</Field.Label>
          <Textarea id="notes" placeholder="Anything we should know" />
        </Field.Field>
        <InputGroup.Root>
          <InputGroup.Addon><Search01Icon /></InputGroup.Addon>
          <InputGroup.Input placeholder="Search gear" />
          <InputGroup.Addon align="inline-end">
            <Kbd.Root>⌘K</Kbd.Root>
          </InputGroup.Addon>
        </InputGroup.Root>
      </Field.Group>
    </div>
    <div class="flex flex-col gap-6">
      <div>
        {@render section("Checkbox, radio group, label")}
        <div class="flex items-center gap-2">
          <Checkbox id="terms" checked /><Label for="terms">Accept terms</Label>
        </div>
        <RadioGroup.Root value="cod" class="mt-4">
          <div class="flex items-center gap-2">
            <RadioGroup.Item value="cod" id="cod" /><Label for="cod">
              Cash on delivery
            </Label>
          </div>
          <div class="flex items-center gap-2">
            <RadioGroup.Item value="card" id="card" /><Label for="card">
              Card
            </Label>
          </div>
        </RadioGroup.Root>
      </div>
      <div>
        {@render section("Select")}
        <Select.Root type="single" bind:value={fruit}>
          <Select.Trigger class="w-48">
            {fruit || "Pick a driver"}
          </Select.Trigger>
          <Select.Content>
            <Select.Group>
              <Select.GroupHeading>Drivers</Select.GroupHeading>
              {#each ["Dynamic", "Balanced armature", "Planar", "Electrostatic"] as item (item)}
                <Select.Item value={item} label={item} />
              {/each}
            </Select.Group>
          </Select.Content>
        </Select.Root>
      </div>
      <div>
        {@render section("Input OTP")}
        <InputOTP.Root maxlength={6}>
          {#snippet children({ cells })}
            <InputOTP.Group>
              {#each cells.slice(0, 3) as cell (cell)}<InputOTP.Slot
                  {cell}
                />{/each}
            </InputOTP.Group>
            <InputOTP.Separator />
            <InputOTP.Group>
              {#each cells.slice(3, 6) as cell (cell)}<InputOTP.Slot
                  {cell}
                />{/each}
            </InputOTP.Group>
          {/snippet}
        </InputOTP.Root>
      </div>
      <div>
        {@render section("Rating, kbd")}
        <div class="flex flex-wrap items-center gap-4">
          <Rating bind:value={rating} precision={0.5} variant="yellow" />
          <Rating value={4} readOnly size={16} />
          <Kbd.Group><Kbd.Root>Ctrl</Kbd.Root><Kbd.Root>K</Kbd.Root></Kbd.Group>
        </div>
      </div>
    </div>
  </section>

  <section>
    {@render section("Form (formsnap)")}
    <form method="POST" use:enhance class="flex max-w-sm flex-col gap-4">
      <Form.Field {form} name="email">
        <Form.Control>
          {#snippet children({ props })}
            <Form.Label>Email</Form.Label>
            <Input {...props} bind:value={$formData.email} />
          {/snippet}
        </Form.Control>
        <Form.Description>We send the receipt here.</Form.Description>
        <Form.FieldErrors />
      </Form.Field>
      <Form.Button class="self-start">Submit</Form.Button>
    </form>
  </section>

  <section class="flex flex-wrap items-center gap-2">
    <div class="w-full">{@render section("Overlays")}</div>
    <Dialog.Root>
      <Dialog.Trigger class={buttonVariants({ variant: "outline" })}>
        Dialog
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Remove item?</Dialog.Title>
          <Dialog.Description>
            It goes back to the shelf for someone else.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer showCloseButton>
          <Button
            variant="destructive"
            onclick={() => toast.success("Removed")}
          >
            Remove
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>

    <Drawer.Root>
      <Drawer.Trigger class={buttonVariants({ variant: "outline" })}>
        Drawer
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Filters</Drawer.Title>
          <Drawer.Description>Narrow the catalogue down.</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>
          <Select.Root type="single">
            <Select.Trigger class="w-full">Brand</Select.Trigger>
            <Select.Content>
              {#each ["Moondrop", "Truthear", "Simgot"] as brand (brand)}<Select.Item
                  value={brand}
                  label={brand}
                />{/each}
            </Select.Content>
          </Select.Root>
        </Drawer.Body>
        <Drawer.Footer>
          <Button onclick={() => toast("Filters applied")}>Apply</Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>

    <Drawer.Root swipeDirection="right">
      <Drawer.Trigger class={buttonVariants({ variant: "outline" })}>
        Side drawer
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header><Drawer.Title>Cart</Drawer.Title></Drawer.Header>
        <Drawer.Body>
          Opens from the trailing edge, mirrored in Arabic.
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>

    <DrawerDialog.Root>
      <DrawerDialog.Trigger class={buttonVariants({ variant: "outline" })}>
        Drawer dialog
      </DrawerDialog.Trigger>
      <DrawerDialog.Content>
        <DrawerDialog.Header>
          <DrawerDialog.Title>Sign in</DrawerDialog.Title>
          <DrawerDialog.Description>
            A drawer below md, a dialog above.
          </DrawerDialog.Description>
        </DrawerDialog.Header>
      </DrawerDialog.Content>
    </DrawerDialog.Root>

    <Popover.Root>
      <Popover.Trigger class={buttonVariants({ variant: "outline" })}>
        Popover
      </Popover.Trigger>
      <Popover.Content>
        <Popover.Header>
          <Popover.Title>Delivery</Popover.Title>
          <Popover.Description>
            One to two days for most of Egypt.
          </Popover.Description>
        </Popover.Header>
      </Popover.Content>
    </Popover.Root>

    <Tooltip.Root>
      <Tooltip.Trigger class={buttonVariants({ variant: "outline" })}>
        Tooltip
      </Tooltip.Trigger>
      <Tooltip.Content>Free returns within 14 days</Tooltip.Content>
    </Tooltip.Root>

    <DropdownMenu.Root>
      <DropdownMenu.Trigger class={buttonVariants({ variant: "outline" })}>
        Menu
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Label>Account</DropdownMenu.Label>
        <DropdownMenu.Item>
          Orders <DropdownMenu.Shortcut>⌘O</DropdownMenu.Shortcut>
        </DropdownMenu.Item>
        <DropdownMenu.CheckboxItem checked>Emails</DropdownMenu.CheckboxItem>
        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger>Language</DropdownMenu.SubTrigger>
          <DropdownMenu.SubContent>
            <DropdownMenu.Item>English</DropdownMenu.Item>
            <DropdownMenu.Item>العربية</DropdownMenu.Item>
          </DropdownMenu.SubContent>
        </DropdownMenu.Sub>
        <DropdownMenu.Separator />
        <DropdownMenu.Item variant="destructive">Sign out</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>

    <Button
      variant="outline"
      onclick={() =>
        toast.success("Added to cart", { description: "Truthear Hexa" })}
    >
      Toast
    </Button>
    <Button
      variant="outline"
      onclick={() =>
        toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
          loading: "Placing order",
          success: "Order placed",
          error: "Couldn't place it",
        })}
    >
      Promise toast
    </Button>
    <Button variant="outline" onclick={() => toast.error("Out of stock")}>
      Error toast
    </Button>
  </section>

  <section>
    {@render section("Navigation menu, breadcrumb, pagination")}
    <NavigationMenu.Root>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger>Categories</NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <ul class="grid w-72 grid-cols-2 gap-1">
              {#each [...iconsMap].slice(0, 6) as [name, Icon] (name)}
                <li>
                  <NavigationMenu.Link
                    href="#{name}"
                    class="flex-row items-center gap-2"
                  >
                    <Icon class="size-4" />{name}
                  </NavigationMenu.Link>
                </li>
              {/each}
            </ul>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
        <NavigationMenu.Item>
          <NavigationMenu.Link href="#brands">Brands</NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
    <Breadcrumb.Root class="mt-6">
      <Breadcrumb.List>
        <Breadcrumb.Item>
          <Breadcrumb.Link href="/">Home</Breadcrumb.Link>
        </Breadcrumb.Item>
        <Breadcrumb.Separator />
        <Breadcrumb.Item><Breadcrumb.Ellipsis /></Breadcrumb.Item>
        <Breadcrumb.Separator />
        <Breadcrumb.Item>
          <Breadcrumb.Page>IEMs</Breadcrumb.Page>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb.Root>
    <Pagination.Root class="mt-6">
      <Pagination.Content>
        <Pagination.Item>
          <Pagination.Previous href="?page=1" />
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link href="?page=1">1</Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link href="?page=2" isActive>2</Pagination.Link>
        </Pagination.Item>
        <Pagination.Item><Pagination.Ellipsis /></Pagination.Item>
        <Pagination.Item><Pagination.Next href="?page=3" /></Pagination.Item>
      </Pagination.Content>
    </Pagination.Root>
  </section>

  <section class="grid gap-6 md:grid-cols-2">
    <div>
      {@render section("Tabs")}
      <Tabs.Root value="specs">
        <Tabs.List>
          <Tabs.Trigger value="specs">Specs</Tabs.Trigger>
          <Tabs.Trigger value="reviews">Reviews</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="specs">
          Impedance 20 Ω, sensitivity 120 dB.
        </Tabs.Content>
        <Tabs.Content value="reviews">No reviews yet.</Tabs.Content>
      </Tabs.Root>
    </div>
    <div>
      {@render section("Accordion")}
      <Accordion.Root type="single">
        <Accordion.Item value="shipping">
          <Accordion.Trigger>How long is shipping?</Accordion.Trigger>
          <Accordion.Content>
            One to two days for most of Egypt.
          </Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="returns">
          <Accordion.Trigger>Can I return it?</Accordion.Trigger>
          <Accordion.Content>Within 14 days, unopened.</Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  </section>

  <section class="grid gap-6 md:grid-cols-2">
    <div>
      {@render section("Item, avatar")}
      <Item.Group>
        <Item.Root variant="outline">
          <Item.Media>
            <Avatar.Root>
              <Avatar.Image src="https://github.com/shadcn.png" alt="" />
              <Avatar.Fallback>GV</Avatar.Fallback>
            </Avatar.Root>
          </Item.Media>
          <Item.Content>
            <Item.Title>Order #1042</Item.Title>
            <Item.Description>Out for delivery</Item.Description>
          </Item.Content>
          <Item.Actions>
            <Button size="sm" variant="outline">Track</Button>
          </Item.Actions>
        </Item.Root>
      </Item.Group>
    </div>
    <div>
      {@render section("Empty")}
      <Empty.Root class="border">
        <Empty.Header>
          <Empty.Media variant="icon"><InboxIcon /></Empty.Media>
          <Empty.Title>No orders yet</Empty.Title>
          <Empty.Description>Your orders show up here.</Empty.Description>
        </Empty.Header>
        <Empty.Content><Button size="sm">Browse gear</Button></Empty.Content>
      </Empty.Root>
    </div>
  </section>

  <section class="grid gap-6 md:grid-cols-2">
    <div>
      {@render section("Carousel")}
      <Carousel.Root class="mx-12">
        <Carousel.Content>
          {#each [1, 2, 3, 4, 5] as slide (slide)}
            <Carousel.Item class="basis-1/2">
              <div
                class="flex aspect-square items-center justify-center rounded-2xl bg-muted text-2xl"
              >
                {slide}
              </div>
            </Carousel.Item>
          {/each}
        </Carousel.Content>
        <Carousel.Previous />
        <Carousel.Next />
      </Carousel.Root>
    </div>
    <div>
      {@render section("Scroll area, separator, skeleton")}
      <ScrollArea class="h-32 rounded-2xl border p-3">
        {#each Array.from({ length: 12 }, (_, i) => i + 1) as line (line)}
          <p class="text-sm">Line {line}</p>
          <Separator class="my-2" />
        {/each}
      </ScrollArea>
      <div class="mt-4 flex items-center gap-3">
        <Skeleton class="size-10 rounded-full" />
        <div class="flex flex-col gap-2">
          <Skeleton class="h-3 w-40" /><Skeleton class="h-3 w-24" />
        </div>
      </div>
    </div>
  </section>

  <section class="grid gap-6 md:grid-cols-3">
    <div class="md:col-span-3">
      {@render section("Store image, aspect ratio")}
    </div>
    <!-- the local Workers runtime has no /cdn-cgi/image, so these load the original URL; the last one is resized and
         shows the error state until the zone has Image Transformations on -->
    {#each [{ alt: "Priority", priority: true }, { alt: "Lazy", priority: false }] as { alt, priority } (alt)}
      <div class="image-well overflow-hidden rounded-2xl">
        <AspectRatio ratio={1}>
          <StoreImage src={image} {alt} {priority} unoptimized />
        </AspectRatio>
      </div>
    {/each}
    <div class="image-well overflow-hidden rounded-2xl">
      <AspectRatio ratio={1}>
        <StoreImage src={image} alt="Resized" />
      </AspectRatio>
    </div>
  </section>

  <section>
    {@render section("Category icons")}
    <div class="flex flex-wrap gap-3">
      {#each [...iconsMap] as [name, Icon] (name)}
        <Tooltip.Root>
          <Tooltip.Trigger
            class="flex size-10 items-center justify-center rounded-xl bg-tile"
          >
            <Icon class="size-5" />
          </Tooltip.Trigger>
          <Tooltip.Content>{name}</Tooltip.Content>
        </Tooltip.Root>
      {/each}
    </div>
  </section>

  <AdminPrimitives heading={section} />
</main>
