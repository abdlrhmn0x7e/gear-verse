import { GUIDE_COPY } from "#lib/guides/copy.ts";
import { m } from "#lib/paraglide/messages.js";
import type { CategorySeo } from "#lib/components/listing/category-seo-section.svelte";
import {
  type CategorySeoConfig,
  type SeoCategorySlug,
} from "#lib/seo/category-content.ts";

type Message = () => string;

/** The copy of each curated category under `guides.categorySeo`, as message functions. */
const CATEGORY_SEO_COPY: Record<
  SeoCategorySlug,
  {
    label: Message;
    metaTitle: Message;
    heading: Message;
    guideHeading: Message;
    guideBody1: Message;
    guideBody2: Message;
    faqs: Record<string, [question: Message, answer: Message]>;
  }
> = {
  iems: {
    label: m.guides_categorySeo_categoryLabels_iems,
    metaTitle: m.guides_categorySeo_categories_iems_metaTitle,
    heading: m.guides_categorySeo_categories_iems_heading,
    guideHeading: m.guides_categorySeo_categories_iems_guideHeading,
    guideBody1: m.guides_categorySeo_categories_iems_guideBody1,
    guideBody2: m.guides_categorySeo_categories_iems_guideBody2,
    faqs: {
      whatAreIems: [
        m.guides_categorySeo_categories_iems_faqs_whatAreIems_question,
        m.guides_categorySeo_categories_iems_faqs_whatAreIems_answer,
      ],
      gaming: [
        m.guides_categorySeo_categories_iems_faqs_gaming_question,
        m.guides_categorySeo_categories_iems_faqs_gaming_answer,
      ],
      dacNeeded: [
        m.guides_categorySeo_categories_iems_faqs_dacNeeded_question,
        m.guides_categorySeo_categories_iems_faqs_dacNeeded_answer,
      ],
      deliveryAndCod: [
        m.guides_categorySeo_categories_iems_faqs_deliveryAndCod_question,
        m.guides_categorySeo_categories_iems_faqs_deliveryAndCod_answer,
      ],
    },
  },
  "iems-dac": {
    label: m.guides_categorySeo_categoryLabels_iems_dac,
    metaTitle: m.guides_categorySeo_categories_iems_dac_metaTitle,
    heading: m.guides_categorySeo_categories_iems_dac_heading,
    guideHeading: m.guides_categorySeo_categories_iems_dac_guideHeading,
    guideBody1: m.guides_categorySeo_categories_iems_dac_guideBody1,
    guideBody2: m.guides_categorySeo_categories_iems_dac_guideBody2,
    faqs: {
      whenNeeded: [
        m.guides_categorySeo_categories_iems_dac_faqs_whenNeeded_question,
        m.guides_categorySeo_categories_iems_dac_faqs_whenNeeded_answer,
      ],
      phoneAndPc: [
        m.guides_categorySeo_categories_iems_dac_faqs_phoneAndPc_question,
        m.guides_categorySeo_categories_iems_dac_faqs_phoneAndPc_answer,
      ],
    },
  },
  "iems-cables": {
    label: m.guides_categorySeo_categoryLabels_iems_cables,
    metaTitle: m.guides_categorySeo_categories_iems_cables_metaTitle,
    heading: m.guides_categorySeo_categories_iems_cables_heading,
    guideHeading: m.guides_categorySeo_categories_iems_cables_guideHeading,
    guideBody1: m.guides_categorySeo_categories_iems_cables_guideBody1,
    guideBody2: m.guides_categorySeo_categories_iems_cables_guideBody2,
    faqs: {
      connectors: [
        m.guides_categorySeo_categories_iems_cables_faqs_connectors_question,
        m.guides_categorySeo_categories_iems_cables_faqs_connectors_answer,
      ],
      inlineMic: [
        m.guides_categorySeo_categories_iems_cables_faqs_inlineMic_question,
        m.guides_categorySeo_categories_iems_cables_faqs_inlineMic_answer,
      ],
    },
  },
  "iems-ear-tips": {
    label: m.guides_categorySeo_categoryLabels_iems_ear_tips,
    metaTitle: m.guides_categorySeo_categories_iems_ear_tips_metaTitle,
    heading: m.guides_categorySeo_categories_iems_ear_tips_heading,
    guideHeading: m.guides_categorySeo_categories_iems_ear_tips_guideHeading,
    guideBody1: m.guides_categorySeo_categories_iems_ear_tips_guideBody1,
    guideBody2: m.guides_categorySeo_categories_iems_ear_tips_guideBody2,
    faqs: {
      whyUpgrade: [
        m.guides_categorySeo_categories_iems_ear_tips_faqs_whyUpgrade_question,
        m.guides_categorySeo_categories_iems_ear_tips_faqs_whyUpgrade_answer,
      ],
      sizing: [
        m.guides_categorySeo_categories_iems_ear_tips_faqs_sizing_question,
        m.guides_categorySeo_categories_iems_ear_tips_faqs_sizing_answer,
      ],
    },
  },
};

export function categorySeoTitles(config: CategorySeoConfig) {
  const copy = CATEGORY_SEO_COPY[config.slug];
  return { metaTitle: copy.metaTitle(), heading: copy.heading() };
}

/** The guide section under a curated category's grid, in the current locale. */
export function categorySeoSection(config: CategorySeoConfig): CategorySeo {
  const copy = CATEGORY_SEO_COPY[config.slug];
  return {
    guideHeading: copy.guideHeading(),
    guideBody1: copy.guideBody1(),
    guideBody2: copy.guideBody2(),
    relatedCategoriesHeading: m.guides_categorySeo_relatedCategoriesHeading(),
    relatedCategories: config.relatedCategories.map((item) => ({
      slug: item.slug,
      label: CATEGORY_SEO_COPY[item.labelKey].label(),
    })),
    guidesHeading: m.guides_categorySeo_guidesHeading(),
    guides: config.guideSlugs.map((slug) => ({
      slug,
      title: GUIDE_COPY[slug].title(),
    })),
    faqHeading: m.guides_categorySeo_faqHeading(),
    faqs: config.faqKeys.map((key) => {
      const [question, answer] = copy.faqs[key]!;
      return { question: question(), answer: answer() };
    }),
  };
}
