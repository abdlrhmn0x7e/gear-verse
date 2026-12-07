<script lang="ts">
  import { browser } from "$app/env";
  import { useQueryClient } from "@tanstack/svelte-query";
  import { onDestroy, onMount } from "svelte";
  import CurrentLocationIcon from "~icons/tabler/current-location";
  import ExternalLinkIcon from "~icons/tabler/external-link";
  import LocationOffIcon from "~icons/tabler/location-off";
  import MapIcon from "~icons/tabler/map";
  import MapPinFilledIcon from "~icons/tabler/map-pin-filled";
  import XIcon from "~icons/tabler/x";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { googleMapsUrl } from "#lib/google-maps.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { ReverseGeocodeResult } from "#lib/schemas/contracts/public/geocoding.ts";
  import { trpc } from "#lib/trpc.ts";
  import { STREET_ZOOM, type Coordinates, type MapFocus } from "./location.ts";

  const NEARBY_ZOOM = 15;
  /** Waits for the pin to settle so a few quick taps cost one lookup. */
  const LOOKUP_DELAY_MS = 700;

  type LocateError = "denied" | "timeout" | "unavailable" | "unsupported";
  type LocateState =
    | { status: "idle" | "locating" }
    | { status: "error"; reason: LocateError };

  const LOCATE_ERRORS: Record<LocateError, () => string> = {
    denied: m.checkout_location_errors_denied,
    timeout: m.checkout_location_errors_timeout,
    unavailable: m.checkout_location_errors_unavailable,
    unsupported: m.checkout_location_errors_unsupported,
  };

  let {
    value,
    onChange,
    onAddressFound,
  }: {
    value: Coordinates | null;
    onChange: (coordinates: Coordinates | null) => void;
    /** Called with what the address lookup found at the pin; never on failure. */
    onAddressFound: (result: ReverseGeocodeResult) => void;
  } = $props();

  const queryClient = useQueryClient();
  let locate = $state<LocateState>({ status: "idle" });
  let focus = $state<MapFocus | null>(null);
  let isLookingUp = $state(false);
  let lookupTimer: ReturnType<typeof setTimeout> | undefined;
  let lookupId = 0;
  // bumped by every locate request and every pin the customer places, so a late GPS reading never moves their pin
  let locateRun = 0;

  function locateError(error: GeolocationPositionError): LocateError {
    if (error.code === error.PERMISSION_DENIED) return "denied";
    if (error.code === error.TIMEOUT) return "timeout";
    return "unavailable";
  }

  function toCoordinates(position: GeolocationPosition): Coordinates {
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  }

  // when location is already allowed, open the map where the customer is, without dropping a pin they didn't ask for;
  // only on open: a pin set later must not pull the camera away
  onMount(() => {
    if (value || !navigator.permissions || !navigator.geolocation) return;

    let cancelled = false;
    void navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => {
        if (cancelled || permission.state !== "granted") return;
        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (cancelled) return;
            focus ??= {
              coordinates: toCoordinates(position),
              zoom: NEARBY_ZOOM,
              key: 0,
            };
          },
          () => undefined,
          { maximumAge: 5 * 60_000, timeout: 10_000 },
        );
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  });

  onDestroy(() => clearTimeout(lookupTimer));

  function lookUpAddress(coordinates: Coordinates) {
    clearTimeout(lookupTimer);
    const id = ++lookupId;
    isLookingUp = true;

    lookupTimer = setTimeout(() => {
      // rounded like the server's cache, so nearby drops share a lookup here too
      const input = {
        latitude: Number(coordinates.latitude.toFixed(4)),
        longitude: Number(coordinates.longitude.toFixed(4)),
      };
      queryClient
        .fetchQuery({
          queryKey: ["public", "geocoding", "reverse", input],
          queryFn: () => trpc.public.geocoding.queries.reverse.query(input),
          staleTime: Infinity,
          retry: false,
        })
        .then((result) => {
          if (id === lookupId && result) onAddressFound(result);
        })
        // the pin saves without an address; the customer types it instead
        .catch(() => undefined)
        .finally(() => {
          if (id === lookupId) isLookingUp = false;
        });
    }, LOOKUP_DELAY_MS);
  }

  function handlePinChange(coordinates: Coordinates) {
    locate = { status: "idle" };
    onChange(coordinates);
    lookUpAddress(coordinates);
  }

  function handleClear() {
    clearTimeout(lookupTimer);
    lookupId++;
    isLookingUp = false;
    onChange(null);
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      locate = { status: "error", reason: "unsupported" };
      return;
    }

    locate = { status: "locating" };
    // A quick network fix (Wi-Fi or cell, about a second) drops the pin, then GPS refines it. Asking only for high
    // accuracy left people waiting the whole timeout, and fails outright where no GPS exists; the error shows only
    // when both readings fail.
    const run = ++locateRun;
    let placed = false;
    let precise = false;
    let failures = 0;
    function place(position: GeolocationPosition, isPrecise: boolean) {
      if (run !== locateRun || precise) return;
      placed = true;
      precise = isPrecise;
      const coordinates = toCoordinates(position);
      focus = { coordinates, zoom: STREET_ZOOM, key: (focus?.key ?? 0) + 1 };
      handlePinChange(coordinates);
    }
    function fail(error: GeolocationPositionError) {
      failures++;
      if (run !== locateRun || placed) return;
      if (error.code === error.PERMISSION_DENIED || failures === 2) {
        locate = { status: "error", reason: locateError(error) };
      }
    }
    navigator.geolocation.getCurrentPosition(
      (position) => place(position, false),
      fail,
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
    navigator.geolocation.getCurrentPosition(
      (position) => place(position, true),
      fail,
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  }

  const mapsUrl = $derived(googleMapsUrl(value));
</script>

<div class="space-y-3">
  <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
    <div class="space-y-0.5">
      <p class="text-sm font-medium">{m.checkout_location_title()}</p>
      <p class="text-xs text-muted-foreground">{m.checkout_location_hint()}</p>
    </div>
    <Button
      variant="outline"
      onclick={handleLocate}
      disabled={locate.status === "locating"}
    >
      {#if locate.status === "locating"}
        <Spinner size="small" data-icon="inline-start" />
        {m.checkout_location_locating()}
      {:else}
        <CurrentLocationIcon data-icon="inline-start" />
        {m.checkout_location_locate()}
      {/if}
    </Button>
  </div>

  {#if locate.status === "error"}
    <p role="alert" class="flex gap-2 text-sm text-pretty text-muted-foreground">
      <LocationOffIcon class="mt-0.5 size-4 shrink-0 text-foreground" />
      {LOCATE_ERRORS[locate.reason]()}
    </p>
  {/if}

  <!-- data-drawer-no-drag: panning the map must not swipe the drawer it sits in -->
  <div
    data-drawer-no-drag
    class="relative h-52 overflow-hidden rounded-2xl border border-input bg-input-background sm:h-60"
  >
    <!-- MapLibre is over a megabyte, so it loads only once the form is on screen -->
    {#if browser}
      {#await import("./location-map.svelte")}
        {@render placeholder()}
      {:then { default: LocationMap }}
        <LocationMap
          pin={value}
          {focus}
          onPinChange={(coordinates) => {
            locateRun++;
            handlePinChange(coordinates);
          }}
        />
      {:catch}
        {@render placeholder()}
      {/await}
    {:else}
      {@render placeholder()}
    {/if}
    {#if !value}
      <p
        class="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border bg-popover/90 px-3 py-1 text-xs font-medium whitespace-nowrap text-foreground shadow-sm surface-floating"
      >
        {m.checkout_location_tapToPin()}
      </p>
    {/if}
  </div>

  {#if value && mapsUrl}
    <div
      class="flex items-center gap-3 rounded-2xl border border-input bg-input-background py-1.5 ps-3.5 pe-1.5"
    >
      {#if isLookingUp}
        <Spinner size="small" class="shrink-0 text-muted-foreground" />
      {:else}
        <MapPinFilledIcon class="size-4 shrink-0 text-primary" />
      {/if}
      <div class="flex min-w-0 flex-1 flex-col items-start">
        <p class="flex max-w-full min-w-0 items-baseline gap-2 text-sm">
          <span class="font-medium whitespace-nowrap">
            {m.checkout_location_pinned()}
          </span>
          <span
            class="truncate text-xs text-muted-foreground tabular-nums"
            dir="ltr"
          >
            {value.latitude.toFixed(5)}, {value.longitude.toFixed(5)}
          </span>
        </p>
        <Button
          variant="ghost"
          size="sm"
          class="-ms-2.5"
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLinkIcon data-icon="inline-start" />
          {m.checkout_location_openInMaps()}
        </Button>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={m.checkout_location_removePin()}
        onclick={handleClear}
      >
        <XIcon />
      </Button>
    </div>
  {/if}
</div>

{#snippet placeholder()}
  <div
    class="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground"
  >
    <MapIcon class="size-6 opacity-60" />
    {m.checkout_location_loadingMap()}
  </div>
{/snippet}
