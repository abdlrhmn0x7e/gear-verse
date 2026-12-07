import { getContext, hasContext, setContext } from "svelte";
import type {
  EmblaCarouselType,
  EmblaOptionsType,
  EmblaPluginType,
} from "embla-carousel";
import type { WithElementRef } from "#lib/utils/cn.ts";
import type { HTMLAttributes } from "svelte/elements";

export type CarouselAPI = EmblaCarouselType;
export type CarouselOptions = Partial<EmblaOptionsType>;
export type CarouselPlugins = EmblaPluginType[];

export type CarouselProps = {
  opts?: CarouselOptions;
  plugins?: CarouselPlugins;
  setApi?: (api: CarouselAPI | undefined) => void;
  orientation?: "horizontal" | "vertical";
} & WithElementRef<HTMLAttributes<HTMLDivElement>>;

const EMBLA_CAROUSEL_CONTEXT = Symbol("EMBLA_CAROUSEL_CONTEXT");

export type EmblaContext = {
  api: CarouselAPI | undefined;
  orientation: "horizontal" | "vertical";
  scrollNext: () => void;
  scrollPrev: () => void;
  canScrollNext: boolean;
  canScrollPrev: boolean;
  options: CarouselOptions;
  plugins: CarouselPlugins;
  onInit: (api: CarouselAPI) => void;
  scrollTo: (index: number, jump?: boolean) => void;
  scrollSnaps: number[];
  selectedIndex: number;
};

export function setEmblaContext(config: EmblaContext): EmblaContext {
  setContext(EMBLA_CAROUSEL_CONTEXT, config);
  return config;
}

export function getEmblaContext(name = "This component") {
  if (!hasContext(EMBLA_CAROUSEL_CONTEXT)) {
    throw new Error(`${name} must be used within a <Carousel.Root> component`);
  }
  return getContext<EmblaContext>(EMBLA_CAROUSEL_CONTEXT);
}
