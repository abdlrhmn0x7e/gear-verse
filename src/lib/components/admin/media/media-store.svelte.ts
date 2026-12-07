import { createContext } from "svelte";
import type { CreateProductMediaInput } from "#lib/schemas/entities/product.ts";

export type SelectedMedia = CreateProductMediaInput & { url: string };

/**
 * The media picked so far, shared by the media dialog and the dropzones under
 * one form. Give a form its own with `setMediaStore(new MediaStore(...))`.
 */
export class MediaStore {
  selected = $state<SelectedMedia[]>([]);
  previewUrl = $state<string | null>(null);
  /** The most media that can be picked; leave it out for no limit. */
  readonly maxFiles?: number;

  constructor({
    selected = [],
    maxFiles,
  }: { selected?: SelectedMedia[]; maxFiles?: number } = {}) {
    this.selected = selected;
    this.maxFiles = maxFiles;
  }

  get full() {
    return this.maxFiles !== undefined && this.selected.length >= this.maxFiles;
  }

  has(mediaId: number) {
    return this.selected.some((media) => media.mediaId === mediaId);
  }

  set(media: SelectedMedia[]) {
    this.selected = media;
  }

  /** Adds media after the ones picked; with `maxFiles` of 1, replaces them. */
  add(media: SelectedMedia[]) {
    this.selected =
      this.maxFiles === 1
        ? media.slice(0, 1)
        : [...this.selected, ...media.filter((m) => !this.has(m.mediaId))];
  }

  remove(mediaId: number) {
    this.selected = this.selected.filter((media) => media.mediaId !== mediaId);
  }

  /** Picks or unpicks one, and returns false when the pick would go over `maxFiles`. */
  toggle(media: SelectedMedia, picked = !this.has(media.mediaId)) {
    if (!picked) {
      this.remove(media.mediaId);
      return true;
    }
    if (this.maxFiles === 1) {
      this.selected = [media];
      return true;
    }
    if (this.full) return false;
    this.add([media]);
    return true;
  }
}

const [getMediaStore, setMediaStore, hasMediaStore] =
  createContext<MediaStore>();
export { getMediaStore, hasMediaStore, setMediaStore };
