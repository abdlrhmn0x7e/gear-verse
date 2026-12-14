import { whenIdle } from "#lib/hooks/when-idle.ts";
import { getLocale, type Locale } from "#lib/paraglide/runtime.js";
import { loadGoogleScript, MERCHANT_ID } from "./google-reviews.ts";

type MerchantWidget = {
  start: (options: {
    merchant_id: number;
    region: "EG";
    language: Locale;
    position: "LEFT_BOTTOM" | "RIGHT_BOTTOM";
    bottomMargin: number;
    mobileBottomMargin: number;
  }) => void;
};

/** Google appends the widget to the body, outside the product page Svelte removes on navigation. */
export function mountGoogleStoreWidget() {
  let active = true;
  let unload: (() => void) | undefined;

  function start() {
    const { merchantwidget } = window as Window & {
      merchantwidget?: MerchantWidget;
    };
    if (typeof merchantwidget?.start !== "function") {
      throw new Error(
        "Google's store widget loaded without merchantwidget.start",
      );
    }

    const language = getLocale();
    const buyBar = document.querySelector<HTMLElement>('[data-slot="buy-bar"]');
    const bottomMargin = (buyBar?.offsetHeight ?? 0) + 16;
    merchantwidget.start({
      merchant_id: MERCHANT_ID,
      region: "EG",
      language,
      position: language === "ar" ? "RIGHT_BOTTOM" : "LEFT_BOTTOM",
      bottomMargin,
      mobileBottomMargin: bottomMargin,
    });
  }

  whenIdle(() => {
    if (!active) return;
    unload = loadGoogleScript(
      "merchantWidgetScript",
      "https://www.gstatic.com/shopping/merchant/merchantwidget.js",
      start,
    );
  });
  return () => {
    active = false;
    unload?.();
    document.getElementById("google-merchantwidget-iframe-wrapper")?.remove();
  };
}
