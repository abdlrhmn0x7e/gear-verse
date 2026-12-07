// Self-check for product-form.ts: `bun src/lib/admin/products/product-form-check.ts` exits non-zero on a regression.
import assert from "node:assert/strict";
import {
  editProductInput,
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

console.log("product-form-check: ok");
