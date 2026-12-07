<script lang="ts">
  import "maplibre-gl/dist/maplibre-gl.css";
  import { Map as MapLibreMap, Marker, setWorkerUrl } from "maplibre-gl";
  import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
  import { mode } from "mode-watcher";
  import { untrack } from "svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { STREET_ZOOM, type Coordinates, type MapFocus } from "./location.ts";

  setWorkerUrl(workerUrl);

  const STYLES = {
    light: "https://tiles.openfreemap.org/styles/liberty",
    dark: "https://tiles.openfreemap.org/styles/dark",
  };

  const CAIRO: Coordinates = { latitude: 30.0444, longitude: 31.2357 };
  const CITY_ZOOM = 11;
  const DETAIL_ZOOM = 14;

  const PIN_SVG = `<svg viewBox="0 0 24 32" aria-hidden="true" class="h-9 w-7 text-primary drop-shadow-md"><path fill="currentColor" d="M12 0C5.37 0 0 5.3 0 11.86 0 20.8 12 32 12 32s12-11.2 12-20.14C24 5.3 18.63 0 12 0Z"/><circle cx="12" cy="12" r="4.25" class="fill-primary-foreground"/></svg>`;

  let {
    pin,
    focus,
    onPinChange,
  }: {
    pin: Coordinates | null;
    /** Moves the camera whenever its `key` changes; dragging the pin doesn't. */
    focus: MapFocus | null;
    onPinChange: (coordinates: Coordinates) => void;
  } = $props();

  function createPinElement() {
    const element = document.createElement("div");
    // a 44px box around the 28px pin so it's easy to grab with a thumb
    element.className =
      "flex size-11 cursor-grab items-end justify-center active:cursor-grabbing";
    element.innerHTML = PIN_SVG;
    return element;
  }

  function supportsWebGL() {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  }

  function toLngLat({ latitude, longitude }: Coordinates): [number, number] {
    return [longitude, latitude];
  }

  const failed = !supportsWebGL();
  const style = $derived(mode.current === "dark" ? STYLES.dark : STYLES.light);
  let container = $state<HTMLDivElement | null>(null);
  let map = $state<MapLibreMap | null>(null);
  let marker: Marker | null = null;
  // the style the map has, so a theme change swaps it and opening doesn't load it twice
  let appliedStyle = "";

  $effect(() => {
    if (!container || failed) return;

    // where it opens is read once; later pins and focus move the camera themselves
    const { center, zoom } = untrack(() =>
      focus
        ? { center: focus.coordinates, zoom: focus.zoom }
        : pin
          ? { center: pin, zoom: STREET_ZOOM }
          : { center: CAIRO, zoom: CITY_ZOOM },
    );
    let instance: MapLibreMap;
    try {
      instance = new MapLibreMap({
        container,
        style: (appliedStyle = untrack(() => style)),
        center: toLngLat(center),
        zoom,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      });
    } catch {
      return;
    }

    // the compact credit opens expanded and only folds on the first drag, covering a third of a phone-sized map;
    // fold it the same way up front
    instance.once("load", () => {
      instance
        .getContainer()
        .querySelector(".maplibregl-ctrl-attrib")
        ?.classList.remove("maplibregl-compact-show");
    });
    instance.touchZoomRotate.disableRotation();
    instance.keyboard.disableRotation();
    instance.on("click", (event) => {
      onPinChange({ latitude: event.lngLat.lat, longitude: event.lngLat.lng });
      // a tap at city zoom lands blocks away; move in so the pin can be fine-tuned
      if (instance.getZoom() < DETAIL_ZOOM) {
        instance.easeTo({ center: event.lngLat, zoom: STREET_ZOOM - 1 });
      }
    });
    map = instance;

    return () => {
      marker = null;
      map = null;
      instance.remove();
    };
  });

  $effect(() => {
    const next = style;
    const current = untrack(() => map);
    if (!current || next === appliedStyle) return;
    appliedStyle = next;
    current.setStyle(next);
  });

  $effect(() => {
    if (!map) return;

    if (!pin) {
      marker?.remove();
      marker = null;
      return;
    }

    if (!marker) {
      const created = new Marker({
        element: createPinElement(),
        anchor: "bottom",
        draggable: true,
      });
      created.on("dragend", () => {
        const { lat, lng } = created.getLngLat();
        onPinChange({ latitude: lat, longitude: lng });
      });
      marker = created;
    }

    marker.setLngLat(toLngLat(pin)).addTo(map);
  });

  $effect(() => {
    if (!focus) return;
    untrack(() => map)?.flyTo({
      center: toLngLat(focus.coordinates),
      zoom: focus.zoom,
      essential: false,
    });
  });
</script>

<!-- without WebGL the location button and the fields still work -->
{#if failed}
  <div
    class="flex h-full items-center justify-center p-6 text-center text-sm text-balance text-muted-foreground"
  >
    {m.checkout_location_noWebGL()}
  </div>
{:else}
  <!-- sized rather than `absolute inset-0`: maplibre-gl.css is unlayered, so its `position: relative` beats
       Tailwind's layered utilities -->
  <div
    bind:this={container}
    role="application"
    aria-label={m.checkout_location_mapLabel()}
    class="size-full"
  ></div>
{/if}
