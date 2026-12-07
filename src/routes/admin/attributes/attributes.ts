import type { Edge, Node } from "@xyflow/svelte";
import { createContext } from "svelte";
import type { RouterOutput } from "#lib/trpc.ts";

export type Attribute =
  RouterOutput["admin"]["attributes"]["queries"]["getAll"][number];
export type RootCategory =
  RouterOutput["admin"]["categories"]["queries"]["findRoots"][number];
export type AttributeConnection =
  RouterOutput["admin"]["attributes"]["queries"]["getAllConnections"][number];

export type AttributeNode = Node<Attribute, "attribute">;
export type CategoryNode = Node<RootCategory, "category">;
export type LayoutNode = Node<{ label: string }, "layout">;
export type GraphNode = AttributeNode | CategoryNode | LayoutNode;

export const rootsKey = ["admin", "categories", "findRoots"] as const;
export const attributesKey = ["admin", "attributes", "getAll"] as const;
export const connectionsKey = [
  "admin",
  "attributes",
  "getAllConnections",
] as const;
export const attributeValuesKey = (attributeId: number) =>
  ["admin", "attributeValues", "findAll", { attributeId }] as const;

/** The edit and delete dialogs find an attribute's node by this id. */
export function attributeNodeId(id: number) {
  return `attribute-${id}`;
}

/** The record id at the end of a node id: `category-iems-3` is 3. */
export function recordId(nodeId: string) {
  return Number(nodeId.split("-").pop());
}

/** An attribute on the canvas, whether it was loaded or just added. */
export function attributeNode(
  attribute: Attribute,
  index: number,
): AttributeNode {
  return {
    id: attributeNodeId(attribute.id),
    position: { x: 0, y: index * 100 },
    type: "attribute",
    data: attribute,
    // removing an attribute goes through its delete dialog, not Backspace
    deletable: false,
  };
}

/** Attributes down the left, the root categories boxed on the right, as legacy laid them out. */
export function graphNodes(
  attributes: Attribute[],
  categories: RootCategory[],
): GraphNode[] {
  return [
    ...attributes.map(attributeNode),
    {
      id: "categories-layout",
      position: { x: 500, y: 0 },
      type: "layout",
      data: { label: "Root Categories" },
      deletable: false,
      height: categories.length * 50 + 20,
      width: 225,
    },
    ...categories.map((category, index): CategoryNode => ({
      id: `category-${category.slug}-${category.id}`,
      position: { x: 10, y: 50 * index + 20 },
      type: "category",
      data: category,
      deletable: false,
      parentId: "categories-layout",
      extent: "parent",
    })),
  ];
}

export function graphEdges(connections: AttributeConnection[]): Edge[] {
  return connections.map((conn) => ({
    id: `e-${conn.attribute.slug}-${conn.attribute.id}-${conn.category.slug}-${conn.category.id}`,
    source: attributeNodeId(conn.attribute.id),
    target: `category-${conn.category.slug}-${conn.category.id}`,
    type: "custom-edge",
  }));
}

/** What a node's hover bar asks the canvas for: one edit and one delete dialog serve every node. */
export const [getAttributeActions, setAttributeActions] = createContext<{
  edit: (attribute: Attribute) => void;
  remove: (attribute: Attribute) => void;
}>();

/** The surface every node on the canvas sits on: the card fill with a hairline. */
export const nodeSurface =
  "bg-card text-card-foreground rounded-xl shadow-xs ring-1 ring-black/8 dark:ring-white/8";

/**
 * Connectors on a node's edge: small and quiet until the node is hovered or a
 * connection is being dragged to or from them.
 */
export const nodeHandle =
  "size-2.5! min-h-0! min-w-0! border-[1.5px]! border-foreground/25! bg-card! transition-colors group-hover:border-primary! group-hover:bg-primary! [&.connectingfrom]:border-primary! [&.connectingfrom]:bg-primary! [&.connectingto]:border-primary! [&.connectingto]:bg-primary!";
