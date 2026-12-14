export const MERCHANT_ID = 5897968580;

/** Stop pending callbacks on navigation and retry a failed download once. */
export function loadGoogleScript(id: string, src: string, onLoad: () => void) {
  function load(attempt: number): HTMLScriptElement {
    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.onload = onLoad;
    script.onerror = () => {
      script.remove();
      if (attempt === 2)
        throw new Error(`Failed to load Google script from ${src}`);
      console.warn("Retrying Google script", { src, attempt });
      current = load(attempt + 1);
    };
    return document.head.appendChild(script);
  }

  let current = load(1);
  return () => {
    current.onload = null;
    current.onerror = null;
    current.remove();
  };
}
