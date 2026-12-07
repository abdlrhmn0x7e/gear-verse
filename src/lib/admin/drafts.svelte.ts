/**
 * Unsaved forms kept in localStorage, newest first, each expiring a week after its last change. Ported from the
 * zustand store in `app/admin/_stores/draft`: it reads and writes the same shape under the same key, so drafts saved
 * by the Next.js admin carry over.
 *
 * ```ts
 * const drafts = new Drafts<ProductFormValues>("gear-verse-product-drafts");
 * drafts.active;                // the draft being edited, or null
 * drafts.save(values);          // updates the active draft, or starts one
 * ```
 */
import { browser } from "$app/env";

export type Draft<T> = {
  id: string;
  name: string;
  data: Partial<T>;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
};

const DAY = 24 * 60 * 60 * 1000;

export class Drafts<T> {
  drafts = $state<Draft<T>[]>([]);
  activeId = $state<string | null>(null);
  readonly active = $derived(
    this.drafts.find((draft) => draft.id === this.activeId) ?? null,
  );

  constructor(
    private key: string,
    private limits = { maxDrafts: 10, expirationDays: 7 },
  ) {
    // empty on the server; the drafts load in the browser
    if (!browser) return;
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? "null")?.state;
      const now = Date.now();
      this.drafts = (stored?.drafts ?? []).filter(
        (draft: Draft<T>) => draft.expiresAt > now,
      );
      this.activeId = this.drafts.some((d) => d.id === stored?.activeDraftId)
        ? stored.activeDraftId
        : null;
    } catch {
      // unreadable drafts are dropped on the next write
    }
  }

  /** Starts a draft named "Draft N" and makes it the active one. */
  create(data: Partial<T> = {}) {
    const now = Date.now();
    const numbers = this.drafts.map(
      (draft) => Number(/^Draft (\d+)$/.exec(draft.name)?.[1]) || 0,
    );
    const draft: Draft<T> = {
      id: crypto.randomUUID(),
      name: `Draft ${Math.max(0, ...numbers) + 1}`,
      data,
      createdAt: now,
      updatedAt: now,
      expiresAt: now + this.limits.expirationDays * DAY,
    };
    this.drafts = [draft, ...this.drafts].slice(0, this.limits.maxDrafts);
    this.activeId = draft.id;
    this.persist();
    return draft.id;
  }

  /** Writes `data` to the active draft, or starts one with it. */
  save(data: Partial<T>) {
    if (!this.active) return this.create(data);
    const now = Date.now();
    this.edit(this.active.id, {
      data,
      updatedAt: now,
      expiresAt: now + this.limits.expirationDays * DAY,
    });
    return this.active.id;
  }

  rename(id: string, name: string) {
    this.edit(id, { name });
  }

  delete(id: string) {
    this.drafts = this.drafts.filter((draft) => draft.id !== id);
    if (this.activeId === id) this.activeId = null;
    this.persist();
  }

  select(id: string | null) {
    this.activeId = id;
    this.persist();
  }

  private edit(id: string, patch: Partial<Draft<T>>) {
    this.drafts = this.drafts.map((draft) =>
      draft.id === id ? { ...draft, ...patch } : draft,
    );
    this.persist();
  }

  private persist() {
    try {
      localStorage.setItem(
        this.key,
        JSON.stringify({
          state: { drafts: this.drafts, activeDraftId: this.activeId },
          version: 0,
        }),
      );
    } catch {
      // storage full or blocked: the drafts last until the tab closes
    }
  }
}
