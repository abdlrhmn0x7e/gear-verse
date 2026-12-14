type ProductIdentifiers = {
  gtin13: string;
  mpn?: string;
};

// Each code belongs to a single configuration, including its cable and connector.
const identifiersBySlug = new Map<string, ProductIdentifiers>([
  [
    "simgot-ew300-1dd1planar1pzt-tribrid-driver-iems",
    { gtin13: "6971741811856" },
  ],
  [
    "simgot-em6l-1dd-4ba-hybrid-driver-in-ear-monitor",
    { gtin13: "6971741811726", mpn: "EM6L" },
  ],
  [
    "simgot-ew300-dsp-type-c-1dd1planar1pzt-tribrid-driver-iems",
    { gtin13: "6971741810453" },
  ],
  ["tanchjim-bunny-g-gaming-iem", { gtin13: "6972006001531" }],
]);

export function productIdentifiers(
  slug: string,
  variantCount: number,
): ProductIdentifiers | undefined {
  if (variantCount > 0) return;
  return identifiersBySlug.get(slug);
}
