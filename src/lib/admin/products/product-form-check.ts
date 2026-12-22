// Self-check for product-form.ts: `bun src/lib/admin/products/product-form-check.ts` exits non-zero on a regression.
import assert from "node:assert/strict";
import { updateProductInputSchema } from "#lib/schemas/entities/product.ts";
import {
  editProductInput,
  hasDraftContent,
  emptyDraftValues,
  productFormSchema,
  productFormValues,
  type ProductDetails,
  type ProductFormValues,
} from "./product-form.ts";

const product = {
  id: 24,
  title: "Aria",
  summary: "An IEM",
  description: {},
  summaryAr: "سماعة",
  descriptionAr: null,
  published: true,
  condition: "NEW",
  allowBackorder: false,
  featureTags: [{ en: "USB-C DAC Included", ar: "محول USB-C مرفق" }],
  comingSoon: false,
  price: 1000,
  strikeThroughPrice: null,
  profit: 200,
  categoryId: 3,
  brandId: 2,
  seo: {
    pageTitle: "Aria IEM",
    urlHandler: "aria",
    metaDescription: null,
    pageTitleAr: null,
    metaDescriptionAr: null,
  },
  inventory: { id: 7, quantity: 4 },
  thumbnail: { mediaId: 11, url: "https://example.com/a.webp" },
  media: [],
  attributeIds: [],
  options: [],
  variants: [],
} as unknown as ProductDetails;

function edit(change: (values: ProductFormValues) => void) {
  const defaults = productFormValues(product);
  const values = structuredClone(defaults);
  change(values);
  return editProductInput(
    product.id,
    product.inventory?.id,
    defaults,
    values,
    productFormSchema.parse(values),
  );
}

assert.deepEqual(
  edit((values) => (values.seo!.pageTitleAr = "سماعة آريا")),
  {
    id: 24,
    data: { seo: { pageTitleAr: "سماعة آريا" }, inventory: undefined },
  },
);
assert.deepEqual(
  edit((values) => (values.seo!.metaDescriptionAr = "وصف")),
  { id: 24, data: { seo: { metaDescriptionAr: "وصف" }, inventory: undefined } },
);
// a cleared title is sent as "", which the server stores as null
assert.deepEqual(
  edit((values) => (values.seo!.pageTitle = "")),
  { id: 24, data: { seo: { pageTitle: "" }, inventory: undefined } },
);
// the coming soon toggle saves alone, so stock and backorders stay as they are, in both directions
assert.deepEqual(
  edit((values) => (values.comingSoon = true)),
  { id: 24, data: { comingSoon: true, inventory: undefined } },
);
product.comingSoon = true;
assert.deepEqual(
  edit((values) => (values.comingSoon = false)),
  { id: 24, data: { comingSoon: false, inventory: undefined } },
);
// a draft saved before the field existed opens with it off
assert.equal({ ...emptyDraftValues(), title: "Old draft" }.comingSoon, false);

// feature tags are sent whole, trimmed, and an emptied list is sent so the server clears them
assert.deepEqual(
  edit((values) => values.featureTags.push({ en: " Hi-Res ", ar: " " })),
  {
    id: 24,
    data: {
      featureTags: [
        { en: "USB-C DAC Included", ar: "محول USB-C مرفق" },
        { en: "Hi-Res", ar: "" },
      ],
      inventory: undefined,
    },
  },
);
assert.deepEqual(
  edit((values) => values.featureTags.splice(0, 1)),
  { id: 24, data: { featureTags: [], inventory: undefined } },
);
assert.throws(() => edit((values) => (values.featureTags[0].en = " ")));
assert.throws(() =>
  edit((values) => (values.featureTags[0].ar = "م".repeat(41))),
);
assert.throws(() =>
  edit(
    (values) =>
      (values.featureTags = Array.from({ length: 6 }, () => ({
        en: "A",
        ar: "",
      }))),
  ),
);
// an update that leaves the tags out must not clear them
assert.deepEqual(updateProductInputSchema.parse({ title: "Aria 2" }), {
  title: "Aria 2",
});
assert.equal(hasDraftContent({ featureTags: [{ en: "", ar: "" }] }), true);
assert.equal(hasDraftContent({ featureTags: [] }), false);

console.log("product-form-check: ok");
