<script lang="ts">
  import {
    Background,
    SvelteFlow,
    type Connection,
    type Edge,
    type EdgeTypes,
    type NodeTypes,
  } from "@xyflow/svelte";
  import "@xyflow/svelte/dist/style.css";
  import {
    createMutation,
    createQuery,
    useQueryClient,
  } from "@tanstack/svelte-query";
  import { untrack } from "svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import AddAttributeDialog from "./add-attribute-dialog.svelte";
  import AttributeEdge from "./attribute-edge.svelte";
  import AttributeNode from "./attribute-node.svelte";
  import CanvasControls from "./canvas-controls.svelte";
  import CategoryNode from "./category-node.svelte";
  import DeleteAttributeDialog from "./delete-attribute-dialog.svelte";
  import EditAttributeDialog from "./edit-attribute-dialog.svelte";
  import LayoutNode from "./layout-node.svelte";
  import {
    attributesKey,
    graphEdges,
    graphNodes,
    recordId,
    setAttributeActions,
    type Attribute,
    type AttributeConnection,
    type GraphNode,
    type RootCategory,
  } from "./attributes.ts";

  /**
   * Attributes and the root categories they filter, as a graph: a line from an
   * attribute to a category connects them. Drawing one connects, and removing
   * one (its button or Backspace) disconnects.
   */
  let {
    categories,
    attributes,
    connections,
  }: {
    categories: RootCategory[];
    attributes: Attribute[];
    connections: AttributeConnection[];
  } = $props();

  const nodeTypes = {
    attribute: AttributeNode,
    category: CategoryNode,
    layout: LayoutNode,
  } as NodeTypes;
  const edgeTypes = { "custom-edge": AttributeEdge } as EdgeTypes;

  // Svelte Flow's own colours, swapped for the theme's so the canvas follows it.
  // Its stylesheet darkens the canvas under `.dark`; React Flow's didn't, so the card shows through.
  const canvasTheme = [
    "--xy-background-color: transparent",
    "--xy-edge-stroke: color-mix(in oklab, var(--muted-foreground) 55%, transparent)",
    "--xy-edge-stroke-selected: var(--primary)",
    "--xy-connectionline-stroke: var(--primary)",
    "--xy-background-pattern-color: var(--border)",
  ].join(";");

  const queryClient = useQueryClient();
  const attributesQuery = createQuery(() => ({
    queryKey: attributesKey,
    queryFn: () => trpc.admin.attributes.queries.getAll.query(),
    initialData: attributes,
  }));

  // the canvas owns its nodes and edges from here, as legacy's useNodesState did
  let nodes = $state.raw<GraphNode[]>(
    untrack(() => graphNodes(attributes, categories)),
  );
  let edges = $state.raw<Edge[]>(untrack(() => graphEdges(connections)));

  type Link = { attributeId: number; categoryId: number };
  const connect = createMutation(() => ({
    mutationFn: (input: Link) =>
      trpc.admin.attributes.mutations.connect.mutate(input),
  }));
  const disconnect = createMutation(() => ({
    mutationFn: (input: Link) =>
      trpc.admin.attributes.mutations.disconnect.mutate(input),
  }));

  // Handle has already drawn the line; take it back off when the server refuses it
  function onconnect(params: Connection) {
    const attributeId = recordId(params.source);
    const categoryId = recordId(params.target);
    if (!attributeId || !categoryId) return;

    connect.mutate(
      { attributeId, categoryId },
      {
        onError: () => {
          edges = edges.filter(
            (edge) =>
              edge.source !== params.source || edge.target !== params.target,
          );
          toast.error("Couldn't connect the attribute. Try again.");
        },
      },
    );
  }

  // Every removal, from an edge's button or the Backspace key, lands here.
  function ondelete({ edges: deleted }: { edges: Edge[] }) {
    for (const edge of deleted) {
      const attributeId = recordId(edge.source);
      const categoryId = recordId(edge.target);
      if (!attributeId || !categoryId) continue;

      disconnect.mutate(
        { attributeId, categoryId },
        {
          // put the line back when the server keeps the connection
          onError: () => {
            edges = [...edges, edge];
            toast.error("Couldn't remove the connection. Try again.");
          },
        },
      );
    }
  }

  let editing = $state<Attribute | null>(null);
  let editOpen = $state(false);
  let deleting = $state<Attribute | null>(null);
  let deleteOpen = $state(false);
  setAttributeActions({
    edit: (attribute) => {
      editing = attribute;
      editOpen = true;
    },
    remove: (attribute) => {
      deleting = attribute;
      deleteOpen = true;
    },
  });
</script>

<div class="size-full">
  <SvelteFlow
    bind:nodes
    bind:edges
    {nodeTypes}
    {edgeTypes}
    defaultEdgeOptions={{ type: "custom-edge" }}
    {onconnect}
    {ondelete}
    proOptions={{ hideAttribution: true }}
    style={canvasTheme}
    maxZoom={1.5}
    fitView
  >
    <Background gap={20} size={1.5} />

    <AddAttributeDialog
      class="absolute top-0 right-0 z-10 bg-background"
      attributesLength={attributesQuery.data?.length ?? 0}
    />
    <EditAttributeDialog attribute={editing} bind:open={editOpen} />
    <DeleteAttributeDialog
      attribute={deleting}
      bind:open={deleteOpen}
      onDeleted={(nodeId) => {
        nodes = nodes.filter((node) => node.id !== nodeId);
        edges = edges.filter((edge) => edge.source !== nodeId);
      }}
    />

    <CanvasControls />
  </SvelteFlow>
</div>
