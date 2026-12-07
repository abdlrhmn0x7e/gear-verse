import { Editor, type JSONContent } from "@tiptap/core";
import { FileHandler } from "@tiptap/extension-file-handler";
import { UndoRedo } from "@tiptap/extensions";
import { contentExtensions } from "./content-extensions.ts";

export type { JSONContent };

/** The image types a drop or paste uploads: the ones the upload routes accept. */
export const EDITOR_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** One image node per URL, as stored descriptions hold them. */
export function imageNodes(urls: string[]): JSONContent[] {
  return urls.map((src) => ({ type: "image", attrs: { src } }));
}

/**
 * The admin's description editor: the stored description's nodes and marks,
 * plus undo and image drops and pastes. `uploadImages` uploads the files and
 * returns their URLs, which land where they were dropped or pasted.
 */
export function createVerseEditor({
  element,
  content,
  arabic = false,
  label,
  onUpdate,
  onTransaction,
  uploadImages,
}: {
  element: HTMLElement;
  content?: JSONContent | null;
  /** Arabic copy: right to left inside an LTR admin */
  arabic?: boolean;
  /** the field's name for screen readers, which can't follow a label to a contenteditable */
  label?: string;
  onUpdate?: (json: JSONContent) => void;
  onTransaction?: (editor: Editor) => void;
  uploadImages: (files: File[]) => Promise<string[]>;
}) {
  async function insertImages(editor: Editor, files: File[], pos: number) {
    const urls = await uploadImages(files).catch(() => []);
    if (urls.length === 0 || editor.isDestroyed) return;
    editor.chain().insertContentAt(pos, imageNodes(urls)).focus().run();
  }

  return new Editor({
    element,
    extensions: [
      UndoRedo,
      ...contentExtensions,
      FileHandler.configure({
        allowedMimeTypes: EDITOR_IMAGE_TYPES,
        onDrop: (editor, files, pos) => void insertImages(editor, files, pos),
        onPaste: (editor, files, htmlContent) => {
          // pasted HTML carries its own images, which the editor pastes as links to where they came from
          if (htmlContent) return;
          void insertImages(editor, files, editor.state.selection.anchor);
        },
      }),
    ],
    // a new product starts its description as {}, which isn't a document
    content: content?.type ? content : undefined,
    editorProps: {
      // on the root rather than through the textDirection option, which writes a dir attribute into every stored node
      attributes: {
        class:
          "m-auto prose prose-leading-2 prose-pink focus-visible:outline-none",
        ...(arabic && { dir: "rtl", lang: "ar" }),
        ...(label && {
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": label,
        }),
      },
    },
    onUpdate: ({ editor }) => onUpdate?.(editor.getJSON()),
    onTransaction: ({ editor }) => onTransaction?.(editor),
  });
}
