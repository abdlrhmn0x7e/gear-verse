<script lang="ts">
  import ExternalLinkIcon from "~icons/tabler/external-link";
  import PackageOpenIcon from "~icons/lucide/package-open";
  import PencilIcon from "~icons/lucide/pencil";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { createQuery } from "@tanstack/svelte-query";
  import { format, parseISO } from "date-fns";
  import { MediaQuery } from "svelte/reactivity";
  import { Clipboard } from "#lib/admin/clipboard.svelte.ts";
  import { formatAddressLine, telLink } from "#lib/admin/orders/format.ts";
  import { orderDetailsKey } from "#lib/admin/orders/orders.ts";
  import { aramexTrackingUrl } from "#lib/aramex.ts";
  import CopyButton from "#lib/components/admin/copy-button.svelte";
  import CopyIconSwap from "#lib/components/admin/copy-icon-swap.svelte";
  import OrderReviews from "#lib/components/admin/reviews/order-reviews.svelte";
  import OrderStatusBadge from "#lib/components/admin/order-status-badge.svelte";
  import PaymentMethodBadge from "#lib/components/admin/payment-method-badge.svelte";
  import WhatsappActions from "#lib/components/admin/whatsapp-actions.svelte";
  import Heading from "#lib/components/heading.svelte";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { googleMapsUrl } from "#lib/google-maps.ts";
  import { trpc } from "#lib/trpc.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import type { Snippet } from "svelte";
  import DeleteOrderDialog from "./delete-order-dialog.svelte";
  import ItemStatusSelect from "./item-status-select.svelte";

  /**
   * An order's details: customer, delivery, status and items, with its WhatsApp, edit and delete actions. Open while
   * `orderId` or `editId` is set; an edit opens over the details, so an edit link on its own opens them too. It holds
   * no URL state: the page passes the ids and hears the changes.
   */
  let {
    orderId,
    editId = null,
    onClose,
    onEdit,
    onEditClose,
  }: {
    orderId: number | null;
    /** The order being edited in the drawer over this one. */
    editId?: number | null;
    onClose: () => void;
    onEdit: (id: number) => void;
    onEditClose: () => void;
  } = $props();

  const mobile = new MediaQuery("max-width: 767px");
  const open = $derived((orderId ?? editId) !== null);
  // held while the drawer closes, so it doesn't blank out under the animation
  let shown = $state<number | null>(null);
  $effect.pre(() => {
    const id = orderId ?? editId;
    if (id !== null) shown = id;
  });

  const details = createQuery(() => ({
    queryKey: orderDetailsKey(shown ?? 0),
    queryFn: () =>
      trpc.admin.orders.queries.findDetailsById.query({ id: shown! }),
    enabled: shown !== null,
  }));

  const clipboard = new Clipboard();
  const locationClipboard = new Clipboard();
  let renaming = $state(false);
  let deleting = $state(false);

  // the nested drawers load the first time they're wanted
  let renameDrawer =
    $state<Promise<typeof import("./rename-guest-drawer.svelte")>>();
  let editDrawer =
    $state<Promise<typeof import("./edit-order-drawer.svelte")>>();
  $effect(() => {
    if (renaming) renameDrawer ??= import("./rename-guest-drawer.svelte");
  });
  $effect(() => {
    if (editId !== null) editDrawer ??= import("./edit-order-drawer.svelte");
  });

  const placed = (date: Date) => format(date, "dd MMM yyyy, HH:mm");
  const day = (date: string) => format(parseISO(date), "dd MMM yyyy");
</script>

{#snippet detailRow(label: string, value: Snippet)}
  <div class="grid grid-cols-2 gap-2">
    <p>{label}</p>
    <div class="min-w-0 text-muted-foreground">{@render value()}</div>
  </div>
{/snippet}

{#snippet copyable(
  text: string,
  label: string,
  success: string,
  children?: Snippet,
)}
  <!-- a value with a small copy button after it; `children` replaces the plain text, e.g. with a link -->
  <div class="flex items-start gap-1">
    <span class="min-w-0 pt-0.5">
      {#if children}{@render children()}{:else}{text}{/if}
    </span>
    <CopyButton {text} {label} {success} />
  </div>
{/snippet}

{#snippet sectionHeading(title: string, action?: Snippet)}
  <div class="flex min-h-8 items-center justify-between gap-2">
    <Heading level={4}>{title}</Heading>
    {@render action?.()}
  </div>
{/snippet}

{#snippet skeleton()}
  <Drawer.Header>
    <Drawer.Title class="sr-only">Order Details</Drawer.Title>
    <div class="flex items-center justify-between">
      <Skeleton class="h-6 w-32" />
      <div class="flex items-center gap-2">
        {#each { length: 4 }, index (index)}
          <Skeleton class="h-9 w-9 rounded-md" />
        {/each}
      </div>
    </div>
    <div class="mt-2 flex items-center gap-2">
      <Skeleton class="h-10 w-10 rounded-full" />
      <Skeleton class="h-4 w-40" />
    </div>
  </Drawer.Header>
  <div
    class="max-h-full space-y-6 divide-y overflow-y-auto px-4 [&>div]:pb-6 [&>div:last-child]:pb-0"
  >
    <div class="flex flex-col gap-4">
      {#each { length: 5 }, index (index)}
        <div class="grid grid-cols-2">
          <Skeleton class="h-4 w-24" />
          <Skeleton class="h-4 w-40" />
        </div>
      {/each}
    </div>
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-2">
        <Skeleton class="h-6 w-28" />
        <Skeleton class="h-4 w-32" />
      </div>
      <div class="flex flex-col gap-4">
        {#each { length: 3 }, index (index)}
          <div class="flex items-center gap-3">
            <Skeleton class="size-24 shrink-0 rounded-md" />
            <div class="flex flex-col gap-1">
              <Skeleton class="h-4 w-1/2" />
              <Skeleton class="ms-auto h-4 w-24" />
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
{/snippet}

<Drawer.Root
  bind:open={() => open, (next) => !next && onClose()}
  swipeDirection={mobile.current ? "down" : "right"}
>
  <Drawer.Content class="[--drawer-width:36rem]">
    {#if !details.data}
      {@render skeleton()}
    {:else}
      {@const data = details.data}
      {@const { address, user } = data}
      {@const subtotal = data.items.reduce(
        (sum, item) => sum + item.quantity * item.price,
        0,
      )}
      {@const addressLine = formatAddressLine(address)}
      {@const mapsUrl = googleMapsUrl(address)}
      {@const accountName = user?.name ?? address?.fullName}
      <!-- only orders waiting on a backordered line can ship their lines apart -->
      {@const splits = data.items.some((item) => item.backorderedQuantity > 0)}
      <!-- what a courier needs to deliver it, in the order they read it -->
      {@const shippingDetails = [
        address?.fullName,
        address?.phoneNumber,
        addressLine,
        mapsUrl,
        `Order #${data.id}`,
        data.paymentMethod === "COD"
          ? `Cash on delivery: ${formatCurrency(subtotal, "en")} (shipping prepaid)`
          : "No payment due to the courier.",
      ]
        .filter(Boolean)
        .join("\n")}

      <Drawer.Header>
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 text-start">
            <Drawer.Title>
              Order <span class="tabular-nums">#{data.id}</span>
            </Drawer.Title>
            <Drawer.Description class="tabular-nums">
              Placed {placed(data.createdAt)}
            </Drawer.Description>
          </div>
          <div class="flex items-center gap-2">
            {#if data.confirmation}
              <WhatsappActions confirmation={data.confirmation} size="icon" />
            {/if}
            <Button
              variant="outline"
              size="icon"
              aria-label="Edit order"
              onclick={() => onEdit(data.id)}
            >
              <PencilIcon />
            </Button>
            <Button
              variant="destructive-outline"
              size="icon"
              aria-label="Delete order"
              onclick={() => (deleting = true)}
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>
      </Drawer.Header>

      <div
        class="max-h-full space-y-6 divide-y overflow-y-auto px-4 [&>section]:pb-6 [&>section:last-child]:pb-0"
      >
        <section class="flex flex-col gap-4">
          {@render sectionHeading("Customer")}
          {#snippet account()}
            <div class="flex min-w-0 flex-wrap items-center gap-2">
              <Avatar.Root size="sm">
                <Avatar.Image src={user?.image ?? ""} alt="" />
                <Avatar.Fallback>
                  {accountName?.charAt(0) ?? ""}
                </Avatar.Fallback>
              </Avatar.Root>
              <span class="min-w-0 truncate text-foreground">
                {accountName}
              </span>
              {#if user?.isAnonymous}
                <Badge variant="secondary">Guest</Badge>
              {/if}
            </div>
          {/snippet}
          {@render detailRow("Account", account)}
          {#if user && !user.isAnonymous}
            {#snippet email()}<span class="break-all">
                {user.email}
              </span>{/snippet}
            {@render detailRow("Email", email)}
          {/if}
          {#if user}
            {#snippet orderCount()}
              <div class="flex items-center gap-3">
                <span class="tabular-nums">{user.orderCount}</span>
                <!-- the users list leaves guests out, so their drawer can't open -->
                {#if !user.isAnonymous}
                  <a
                    href="/admin/users?ordersOf={user.id}"
                    class="text-foreground underline-offset-4 hover:underline"
                  >
                    View all
                  </a>
                {/if}
              </div>
            {/snippet}
            {@render detailRow("Orders placed", orderCount)}
          {/if}
          {#if user?.isAnonymous}
            <Button
              variant="outline"
              size="sm"
              class="self-start"
              onclick={() => (renaming = true)}
            >
              <PencilIcon data-icon="inline-start" />
              Set name
            </Button>
            {#if renameDrawer}
              {#await renameDrawer then { default: RenameGuestDrawer }}
                <RenameGuestDrawer
                  userId={user.id}
                  defaultName={address?.fullName ?? ""}
                  bind:open={renaming}
                />
              {/await}
            {/if}
          {/if}
        </section>

        {#if address}
          <section class="flex flex-col gap-4">
            {#snippet copyAll()}
              <Button
                variant="ghost"
                size="sm"
                onclick={() =>
                  void clipboard.copy(shippingDetails, {
                    success: "Shipping details copied",
                    error: "Couldn't copy the shipping details. Try again.",
                  })}
              >
                <CopyIconSwap copied={clipboard.copied} />
                Copy all
              </Button>
            {/snippet}
            {@render sectionHeading("Delivery", copyAll)}
            {#snippet recipient()}
              {@render copyable(
                address.fullName,
                "Copy recipient name",
                "Recipient name copied",
              )}
            {/snippet}
            {@render detailRow("Recipient", recipient)}
            {#snippet phoneLink()}
              <a
                href={telLink(address.phoneNumber)}
                class="text-foreground tabular-nums underline-offset-4 hover:underline"
              >
                {address.phoneNumber}
              </a>
            {/snippet}
            {#snippet phone()}
              {@render copyable(
                address.phoneNumber,
                "Copy phone number",
                "Phone number copied",
                phoneLink,
              )}
            {/snippet}
            {@render detailRow("Phone", phone)}
            {#snippet addressValue()}
              {@render copyable(addressLine, "Copy address", "Address copied")}
            {/snippet}
            {@render detailRow("Address", addressValue)}
            {#if mapsUrl}
              {#snippet location()}
                {@render pinnedLocationBody(mapsUrl)}
              {/snippet}
              {@render detailRow("Location", location)}
            {/if}
          </section>
        {/if}

        <section class="flex flex-col gap-4">
          {@render sectionHeading("Order")}
          {#snippet orderNo()}<span class="tabular-nums">
              #{data.id}
            </span>{/snippet}
          {@render detailRow("Order no.", orderNo)}
          {#snippet status()}<OrderStatusBadge status={data.status} />{/snippet}
          {@render detailRow("Status", status)}
          {#if data.trackingNumber}
            {@const trackingNumber = data.trackingNumber}
            {#snippet trackingLink()}
              <a
                href={aramexTrackingUrl(trackingNumber)}
                target="_blank"
                rel="noopener"
                class="text-foreground tabular-nums underline-offset-4 hover:underline"
              >
                {trackingNumber}
              </a>
            {/snippet}
            {#snippet tracking()}
              {@render copyable(
                trackingNumber,
                "Copy tracking number",
                "Tracking number copied",
                trackingLink,
              )}
            {/snippet}
            {@render detailRow("Tracking no.", tracking)}
          {/if}
          {#snippet payment()}<PaymentMethodBadge
              method={data.paymentMethod}
            />{/snippet}
          {@render detailRow("Payment method", payment)}
          {#if data.shippingFee !== null}
            {@const fee = formatCurrency(data.shippingFee, "en")}
            {#snippet shipping()}{fee}{/snippet}
            {@render detailRow("Shipping", shipping)}
          {/if}
          {#snippet placedAt()}
            <span class="tabular-nums">{placed(data.createdAt)}</span>
          {/snippet}
          {@render detailRow("Placed at", placedAt)}
          {#if data.confirmedOn}
            {@const date = day(data.confirmedOn)}
            {#snippet confirmedOn()}
              <span class="tabular-nums">{date}</span>
            {/snippet}
            {@render detailRow("Confirmed on", confirmedOn)}
          {/if}
          {#if data.deliveredOn}
            {@const date = day(data.deliveredOn)}
            {#snippet deliveredOn()}
              <span class="tabular-nums">{date}</span>
            {/snippet}
            {@render detailRow("Delivered on", deliveredOn)}
          {/if}
          {#snippet updatedAt()}
            <span class="tabular-nums">{placed(data.updatedAt)}</span>
          {/snippet}
          {@render detailRow("Last updated", updatedAt)}
        </section>

        {#key data.id}
          <OrderReviews orderId={data.id} phone={address?.phoneNumber} />
        {/key}

        <section class="space-y-4">
          <div class="flex items-center justify-between gap-2">
            <Heading level={4}>Order Items</Heading>
            <p class="text-sm text-muted-foreground">
              {data.shippingFee === null ? "Subtotal" : "Total"} · {formatCurrency(
                subtotal + (data.shippingFee ?? 0),
                "en",
              )}
            </p>
          </div>

          <div class="flex flex-col gap-4">
            {#if data.items.length === 0}
              <Empty.Root>
                <Empty.Header>
                  <Empty.Media variant="icon"><PackageOpenIcon /></Empty.Media>
                  <Empty.Title>No order items</Empty.Title>
                </Empty.Header>
              </Empty.Root>
            {:else}
              {#each data.items as item, index (`${item.id}-${index}`)}
                <div class="flex items-center gap-3">
                  <ImageWithFallback
                    src={item.thumbnailUrl}
                    alt={item.title}
                    class="size-24 shrink-0"
                    width={512}
                    height={512}
                  />
                  <div class="flex flex-col gap-1">
                    <a
                      href="/admin/products?id={item.productId}"
                      class="font-medium text-pretty hover:underline"
                    >
                      {item.quantity} x {item.title}
                    </a>
                    {#if item.values && item.values.length > 0}
                      <p class="text-sm text-muted-foreground">
                        {item.values.join(", ")}
                      </p>
                    {/if}
                    {#if item.backorderedQuantity > 0}
                      <Badge variant="warning">
                        {item.backorderedQuantity === item.quantity
                          ? "Backorder"
                          : `${item.backorderedQuantity} of ${item.quantity} on backorder`}
                      </Badge>
                    {/if}
                    {#if splits}
                      <ItemStatusSelect
                        itemId={item.id}
                        status={item.status}
                        orderStatus={data.status}
                      />
                    {/if}
                    <p class="ms-auto text-muted-foreground">
                      {formatCurrency(item.quantity * item.price, "en")}
                    </p>
                  </div>
                </div>
              {/each}
            {/if}
          </div>
        </section>
      </div>

      <DeleteOrderDialog
        id={data.id}
        bind:open={deleting}
        onDeleted={onClose}
      />
    {/if}

    {#if editDrawer}
      {#await editDrawer then { default: EditOrderDrawer }}
        <EditOrderDrawer {editId} onClose={onEditClose} />
      {/await}
    {/if}
  </Drawer.Content>
</Drawer.Root>

{#snippet pinnedLocationBody(url: string)}
  <div class="-ms-2.5 flex flex-wrap gap-1">
    <Button
      variant="ghost"
      size="sm"
      href={url}
      target="_blank"
      rel="noreferrer"
    >
      <ExternalLinkIcon data-icon="inline-start" />
      Open in Google Maps
    </Button>
    <Button
      variant="ghost"
      size="sm"
      onclick={() =>
        void locationClipboard.copy(url, {
          success: "Location link copied",
          error: "Couldn't copy the link. Open it in Google Maps instead.",
        })}
    >
      <CopyIconSwap copied={locationClipboard.copied} />
      Copy location link
    </Button>
  </div>
{/snippet}
