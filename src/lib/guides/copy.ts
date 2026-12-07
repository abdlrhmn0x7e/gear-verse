import { m } from "#lib/paraglide/messages.js";
import type { GuideSlug } from "#lib/seo/guides.ts";

type Message = () => string;

type GuideCopy = {
  metaTitle: Message;
  metaDescription: Message;
  title: Message;
  summary: Message;
  intro: Message;
  /** keyed by `GUIDES[slug].sectionKeys`, which set the order */
  sections: Record<string, { heading: Message; body: Message }>;
};

/** Each guide's messages, so pages read them by slug without building keys. */
export const GUIDE_COPY: Record<GuideSlug, GuideCopy> = {
  "best-iems-in-egypt": {
    metaTitle: m.guides_articles_best_iems_in_egypt_metaTitle,
    metaDescription: m.guides_articles_best_iems_in_egypt_metaDescription,
    title: m.guides_articles_best_iems_in_egypt_title,
    summary: m.guides_articles_best_iems_in_egypt_summary,
    intro: m.guides_articles_best_iems_in_egypt_intro,
    sections: {
      whatAreIems: {
        heading:
          m.guides_articles_best_iems_in_egypt_sections_whatAreIems_heading,
        body: m.guides_articles_best_iems_in_egypt_sections_whatAreIems_body,
      },
      forGaming: {
        heading:
          m.guides_articles_best_iems_in_egypt_sections_forGaming_heading,
        body: m.guides_articles_best_iems_in_egypt_sections_forGaming_body,
      },
      forMusic: {
        heading: m.guides_articles_best_iems_in_egypt_sections_forMusic_heading,
        body: m.guides_articles_best_iems_in_egypt_sections_forMusic_body,
      },
      howToPick: {
        heading:
          m.guides_articles_best_iems_in_egypt_sections_howToPick_heading,
        body: m.guides_articles_best_iems_in_egypt_sections_howToPick_body,
      },
      buyingInEgypt: {
        heading:
          m.guides_articles_best_iems_in_egypt_sections_buyingInEgypt_heading,
        body: m.guides_articles_best_iems_in_egypt_sections_buyingInEgypt_body,
      },
    },
  },
  "iems-vs-gaming-headsets": {
    metaTitle: m.guides_articles_iems_vs_gaming_headsets_metaTitle,
    metaDescription: m.guides_articles_iems_vs_gaming_headsets_metaDescription,
    title: m.guides_articles_iems_vs_gaming_headsets_title,
    summary: m.guides_articles_iems_vs_gaming_headsets_summary,
    intro: m.guides_articles_iems_vs_gaming_headsets_intro,
    sections: {
      imagingAndSound: {
        heading:
          m.guides_articles_iems_vs_gaming_headsets_sections_imagingAndSound_heading,
        body: m.guides_articles_iems_vs_gaming_headsets_sections_imagingAndSound_body,
      },
      comfortInEgypt: {
        heading:
          m.guides_articles_iems_vs_gaming_headsets_sections_comfortInEgypt_heading,
        body: m.guides_articles_iems_vs_gaming_headsets_sections_comfortInEgypt_body,
      },
      microphoneOptions: {
        heading:
          m.guides_articles_iems_vs_gaming_headsets_sections_microphoneOptions_heading,
        body: m.guides_articles_iems_vs_gaming_headsets_sections_microphoneOptions_body,
      },
      whenToSwitch: {
        heading:
          m.guides_articles_iems_vs_gaming_headsets_sections_whenToSwitch_heading,
        body: m.guides_articles_iems_vs_gaming_headsets_sections_whenToSwitch_body,
      },
    },
  },
  "usb-c-dac-dongle-guide": {
    metaTitle: m.guides_articles_usb_c_dac_dongle_guide_metaTitle,
    metaDescription: m.guides_articles_usb_c_dac_dongle_guide_metaDescription,
    title: m.guides_articles_usb_c_dac_dongle_guide_title,
    summary: m.guides_articles_usb_c_dac_dongle_guide_summary,
    intro: m.guides_articles_usb_c_dac_dongle_guide_intro,
    sections: {
      threePointFiveVsDsp: {
        heading:
          m.guides_articles_usb_c_dac_dongle_guide_sections_threePointFiveVsDsp_heading,
        body: m.guides_articles_usb_c_dac_dongle_guide_sections_threePointFiveVsDsp_body,
      },
      whyDacMatters: {
        heading:
          m.guides_articles_usb_c_dac_dongle_guide_sections_whyDacMatters_heading,
        body: m.guides_articles_usb_c_dac_dongle_guide_sections_whyDacMatters_body,
      },
      pcVsMobile: {
        heading:
          m.guides_articles_usb_c_dac_dongle_guide_sections_pcVsMobile_heading,
        body: m.guides_articles_usb_c_dac_dongle_guide_sections_pcVsMobile_body,
      },
      upgradeAccessories: {
        heading:
          m.guides_articles_usb_c_dac_dongle_guide_sections_upgradeAccessories_heading,
        body: m.guides_articles_usb_c_dac_dongle_guide_sections_upgradeAccessories_body,
      },
    },
  },
};

/** A guide's card on the index and under "More guides", in the current locale. */
export function guideCard(slug: GuideSlug) {
  return {
    slug,
    title: GUIDE_COPY[slug].title(),
    summary: GUIDE_COPY[slug].summary(),
  };
}
