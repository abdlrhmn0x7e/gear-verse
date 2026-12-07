import {
  announce,
  bindDrag,
  bindDragPreview,
  createAutoScroll,
  dragThreshold,
  type DragPreview,
} from "@ui-sdk/core";
import { getContext, setContext } from "svelte";
import { prefersReducedMotion } from "svelte/motion";
import { toast } from "#lib/components/ui/toast/index.ts";
import type { CategoryTree } from "#lib/schemas/entities/category.ts";
import { findCategory, findParentCategory } from "./categories.ts";

/** A category to drop onto, or the top level. */
export type DropTarget = number | "root";

export type Dragged = {
  kind: "category" | "product";
  id: number;
  name: string;
};

type Point = { x: number; y: number };

// the admin's --ease-out
const easing = "cubic-bezier(0.25, 1, 0.5, 1)";

/**
 * Dropping onto the category tree, as legacy did: a category dropped on a row
 * becomes that row's sub-category, or goes to the top level on the zone under
 * the tree, and a product dropped on a row moves to that category. Rows mark
 * themselves with `data-drop-target`; the tree's grips drag categories, and
 * the products grid reports its drags with `hover` and `dropProduct`.
 */
export class CategoryDrop {
  dragged = $state<Dragged | null>(null);
  /** The target under the pointer, or picked with the keys, while it takes the dragged item. */
  over = $state<DropTarget | null>(null);
  /** Whether the keys hold a category, rather than a pointer. */
  keyboard = $state(false);

  /** The category whose grip keeps the focus as its row moves, until the focus goes elsewhere. */
  #refocus: number | null = null;
  #categories: () => CategoryTree[];
  #selectedId: () => number | undefined;
  #onMove: (id: number, parentId: number | null) => void;

  constructor(options: {
    categories: () => CategoryTree[];
    /** The category whose products show, so a product isn't dropped back on it. */
    selectedId: () => number | undefined;
    /** A category was dropped on a new parent. */
    onMove: (id: number, parentId: number | null) => void;
  }) {
    this.#categories = options.categories;
    this.#selectedId = options.selectedId;
    this.#onMove = options.onMove;
  }

  /** Whether `target` takes what's dragged: somewhere it isn't already, and never inside itself. */
  accepts(target: DropTarget): boolean {
    const dragged = this.dragged;
    if (!dragged) return false;
    if (dragged.kind === "product") {
      return target !== "root" && target !== this.#selectedId();
    }
    const categories = this.#categories();
    const parent = findParentCategory(categories, dragged.id)?.id ?? null;
    if (target === "root") return parent !== null;
    return target !== parent && !this.#isInside(target);
  }

  /** Whether `target` is the dragged category or one under it. */
  #isInside(target: number) {
    const self = findCategory(this.#categories(), this.dragged!.id);
    return !!self && !!findCategory([self], target);
  }

  /** The drop target under a point; the drag copy lets the pointer through. */
  targetAt({ x, y }: Point): DropTarget | undefined {
    for (const el of document.elementsFromPoint(x, y)) {
      const value = el
        .closest<HTMLElement>("[data-drop-target]")
        ?.getAttribute("data-drop-target");
      if (value) return value === "root" ? "root" : Number(value);
    }
    return undefined;
  }

  /** Follows a drag: what moves, and where the pointer is, or `null` once it leaves. */
  hover(dragged: Dragged, point: Point | null) {
    this.dragged = point ? dragged : null;
    const target = point ? this.targetAt(point) : undefined;
    this.over = target !== undefined && this.accepts(target) ? target : null;
  }

  /** A product dropped at `point`: the category it goes to, if one takes it. */
  dropProduct(dragged: Dragged, point: Point): number | null {
    this.hover(dragged, point);
    const target = this.over;
    this.hover(dragged, null);
    if (typeof target !== "number") return null;
    // the copy createReorder drops at once fades where it landed
    const copy = document
      .querySelector("[data-drag-preview]")
      ?.cloneNode(true) as HTMLElement | undefined;
    // a closed popover doesn't show; the copy is fixed and on top without one
    copy?.removeAttribute("popover");
    if (copy) fadeOut(copy);
    this.#say(dragged, target);
    return target;
  }

  /** Starts a pointer drag of a category from its grip. `row` is what the copy shows. */
  pointerdown(event: PointerEvent, row: HTMLElement, dragged: Dragged) {
    if (event.button !== 0 || this.dragged) return;
    const grip = event.currentTarget as HTMLElement;
    const start = { x: event.clientX, y: event.clientY };
    let point = start;
    let preview: DragPreview | undefined;
    const scroller = createAutoScroll({
      ignore: () => preview?.el,
      onScroll: () => this.hover(dragged, point),
    });
    bindDrag(grip, event, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onStart: () => {
        this.dragged = dragged;
        preview = bindDragPreview(row, start);
        // the row's own fill is hover's tint; the copy takes the card fill from its classes
        preview.el.style.removeProperty("background-color");
        announce(`Picked up ${dragged.name}.`, { priority: "assertive" });
      },
      onMove: ({ x, y, event: move }) => {
        move.preventDefault();
        point = { x, y };
        preview?.move(x, y);
        scroller.update(x, y);
        this.hover(dragged, point);
      },
      onEnd: (_event, canceled) => {
        scroller.stop();
        if (!preview) return;
        const target = canceled ? null : this.over;
        if (target === null) flyBack(preview.el);
        else fadeOut(preview.el);
        preview = undefined;
        if (!canceled && target === null) {
          const under = this.targetAt(point);
          if (
            typeof under === "number" &&
            under !== dragged.id &&
            this.#isInside(under)
          ) {
            toast.error(
              "A category can't move inside one of its own sub-categories.",
            );
          }
        }
        this.#finish(target);
      },
    });
  }

  /**
   * The grip's keys: Space or Enter picks the category up, Up and Down pick the
   * category it goes into (or the top level), Space or Enter drops it there, and
   * Escape or Tab puts it back.
   */
  keydown(event: KeyboardEvent, dragged: Dragged) {
    const modified = event.altKey || event.ctrlKey || event.metaKey;
    if (!this.dragged) {
      if (modified || (event.key !== " " && event.key !== "Enter")) return;
      event.preventDefault();
      this.dragged = dragged;
      this.keyboard = true;
      this.over = null;
      announce(
        `Picked up ${dragged.name}. Press Up and Down to pick the category it goes into, Space to drop it there, Escape to cancel.`,
        { priority: "assertive" },
      );
      return;
    }
    if (!this.keyboard || this.dragged.id !== dragged.id) return;
    if (event.key === "Tab") {
      this.#finish(null);
      return;
    }
    if (modified) return;
    event.preventDefault();
    if (event.key === " " || event.key === "Enter") {
      this.#finish(this.over, event.currentTarget as HTMLElement);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      this.#finish(null);
    } else if (["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
      this.#step(event.key);
    }
  }

  /** After the tree renders: gives the focus back to the grip of a category the keys just moved. */
  restoreFocus() {
    if (this.#refocus === null) return;
    const grip = document.querySelector<HTMLElement>(
      `[data-grip="${this.#refocus}"]`,
    );
    const active = document.activeElement;
    if (active === grip) return;
    if (grip && (!active || active === document.body)) grip.focus();
    else this.#refocus = null;
  }

  /** The keys let go of a category whose grip lost focus. */
  blur(dragged: Dragged) {
    if (this.keyboard && this.dragged?.id === dragged.id) this.#finish(null);
  }

  #step(key: string) {
    const targets = [
      ...document.querySelectorAll<HTMLElement>("[data-drop-target]"),
    ].filter((el) => this.accepts(this.#valueOf(el)));
    if (targets.length === 0) return;
    const at = targets.findIndex((el) => this.#valueOf(el) === this.over);
    const index =
      key === "Home"
        ? 0
        : key === "End"
          ? targets.length - 1
          : at < 0
            ? key === "ArrowDown"
              ? 0
              : targets.length - 1
            : (at + (key === "ArrowDown" ? 1 : -1) + targets.length) %
              targets.length;
    const el = targets[index];
    this.over = this.#valueOf(el);
    el.scrollIntoView({ block: "nearest" });
    announce(
      this.over === "root" ? "To the root." : `Into ${el.dataset.dropName}.`,
      {
        priority: "assertive",
      },
    );
  }

  #valueOf(el: HTMLElement): DropTarget {
    const value = el.dataset.dropTarget!;
    return value === "root" ? "root" : Number(value);
  }

  #finish(target: DropTarget | null, grip?: HTMLElement) {
    const dragged = this.dragged;
    this.dragged = null;
    this.over = null;
    this.keyboard = false;
    if (!dragged) return;
    if (target === null) {
      announce(`${dragged.name} stays where it was.`, {
        priority: "assertive",
      });
      return;
    }
    this.#onMove(dragged.id, target === "root" ? null : target);
    this.#say(dragged, target);
    // the row moves in the tree, maybe twice if the save fails, and a move takes the focus off its grip
    if (grip) this.#refocus = dragged.id;
  }

  #say(dragged: Dragged, target: DropTarget) {
    const name =
      target === "root"
        ? undefined
        : findCategory(this.#categories(), target)?.name;
    announce(
      name
        ? `Moved ${dragged.name} into ${name}.`
        : `Moved ${dragged.name} to the root.`,
      { priority: "assertive" },
    );
  }
}

/** The copy fades where it was dropped. */
function fadeOut(copy: HTMLElement) {
  if (!copy.isConnected) document.body.appendChild(copy);
  if (prefersReducedMotion.current) return copy.remove();
  copy
    .animate([{ opacity: 1 }, { opacity: 0, scale: "0.97" }], {
      duration: 150,
      easing,
      fill: "forwards",
    })
    .finished.then(
      () => copy.remove(),
      () => copy.remove(),
    );
}

/** The copy goes back to the row it came from. */
function flyBack(copy: HTMLElement) {
  if (prefersReducedMotion.current) return copy.remove();
  copy
    .animate(
      [
        { translate: copy.style.translate || "0px 0px", opacity: 1 },
        { translate: "0px 0px", opacity: 0.6 },
      ],
      { duration: 200, easing, fill: "forwards" },
    )
    .finished.then(
      () => copy.remove(),
      () => copy.remove(),
    );
}

const key = Symbol("category-drop");

export const setCategoryDrop = (drop: CategoryDrop) => setContext(key, drop);
export const getCategoryDrop = () => getContext<CategoryDrop>(key);
