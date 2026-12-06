/**
 * A JSON-LD script tag for `{@html}` inside `<svelte:head>`. Svelte can't interpolate inside `<script>`, so the tag is
 * written whole; `<` is escaped so no value can close it. A function, not a component: in dev, Svelte 5.60 loses its
 * render context after a component renders inside `<svelte:head>`, and the next head element throws.
 */
export function jsonLdScript(data: Record<string, unknown>) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}
