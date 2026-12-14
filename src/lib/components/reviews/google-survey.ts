import { getLocale, type Locale } from "#lib/paraglide/runtime.js";
import { loadGoogleScript, MERCHANT_ID } from "./google-reviews.ts";

type Survey = {
  order_id: string;
  email: string;
  estimated_delivery_date: string;
};

type GooglePlatform = {
  ___gcfg?: { lang: Locale };
  gapi?: {
    load: (module: "surveyoptin", ready: () => void) => void;
    surveyoptin?: {
      render: (
        options: Survey & {
          merchant_id: number;
          delivery_country: "EG";
          opt_in_style: "BOTTOM_TRAY";
        },
      ) => void;
    };
  };
};

export function mountGoogleSurvey(survey: Survey) {
  const google = window as Window & GooglePlatform;
  google.___gcfg = { lang: getLocale() };
  let active = true;
  const unload = loadGoogleScript(
    "googleReviewPlatform",
    "https://apis.google.com/js/platform.js",
    () => {
      const { gapi } = google;
      if (typeof gapi?.load !== "function") {
        throw new Error("Google's platform script loaded without gapi.load");
      }
      gapi.load("surveyoptin", () => {
        if (!active) return;
        if (typeof gapi.surveyoptin?.render !== "function") {
          throw new Error(
            "Google's review survey loaded without surveyoptin.render",
          );
        }
        gapi.surveyoptin.render({
          merchant_id: MERCHANT_ID,
          delivery_country: "EG",
          opt_in_style: "BOTTOM_TRAY",
          ...survey,
        });
      });
    },
  );

  return () => {
    active = false;
    unload();
    delete google.___gcfg;
  };
}
