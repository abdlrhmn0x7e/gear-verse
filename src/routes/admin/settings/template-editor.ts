import {
  Editor,
  mergeAttributes,
  Node,
  nodeInputRule,
  type JSONContent,
} from "@tiptap/core";
import Document from "@tiptap/extension-document";
import { Paragraph } from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { UndoRedo } from "@tiptap/extensions";
import { PLACEHOLDER_PATTERN } from "#lib/order-message.ts";

/** What a message can have filled in: the `{{key}}` it is stored as, and the name on its chip. */
export type Placeholders = readonly { key: string; label: string }[];

/** A `{{key}}` token shown as one chip, so it can't be half deleted or mistyped. */
const Placeholder = Node.create<{ placeholders: Placeholders }>({
  name: "placeholder",
  group: "inline",
  inline: true,
  atom: true,
  selectable: false,

  addOptions() {
    return { placeholders: [] };
  },

  addAttributes() {
    return {
      key: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-placeholder"),
        renderHTML: (attributes: { key: string }) => ({
          "data-placeholder": attributes.key,
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-placeholder]" }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        class:
          "mx-0.5 rounded-md bg-brand-subtle px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-brand-text",
        dir: "ltr",
      }),
      this.options.placeholders.find(({ key }) => key === node.attrs.key)
        ?.label ?? node.attrs.key,
    ];
  },

  renderText({ node }) {
    return `{{${node.attrs.key}}}`;
  },

  addInputRules() {
    const keys = this.options.placeholders.map(({ key }) => key).join("|");
    return [
      nodeInputRule({
        find: new RegExp(`\\{\\{(${keys})\\}\\}$`),
        type: this.type,
        getAttributes: (match) => ({ key: match[1] }),
      }),
    ];
  },
});

/** One paragraph per line, each `{{key}}` of a known placeholder as a chip. */
export function toDoc(
  template: string,
  placeholders: Placeholders,
): JSONContent {
  return {
    type: "doc",
    content: template.split("\n").map((line) => {
      const content: JSONContent[] = [];
      let last = 0;
      for (const match of line.matchAll(PLACEHOLDER_PATTERN)) {
        const key = match[1]!;
        if (!placeholders.some((known) => known.key === key)) continue;
        if (match.index > last) {
          content.push({ type: "text", text: line.slice(last, match.index) });
        }
        content.push({ type: "placeholder", attrs: { key } });
        last = match.index + match[0].length;
      }
      if (last < line.length) {
        content.push({ type: "text", text: line.slice(last) });
      }
      return { type: "paragraph", content };
    }),
  };
}

/** The template as stored: one line per paragraph, chips back as `{{key}}`. */
export const templateText = (editor: Editor) =>
  editor.getText({ blockSeparator: "\n" });

export function createTemplateEditor({
  element,
  value,
  placeholders,
  label,
  onChange,
}: {
  element: HTMLElement;
  value: string;
  placeholders: Placeholders;
  /** the field's name for screen readers, which can't follow a label to a contenteditable */
  label: string;
  onChange: (value: string) => void;
}) {
  return new Editor({
    element,
    extensions: [
      Document,
      Paragraph,
      Text,
      Placeholder.configure({ placeholders }),
      UndoRedo,
    ],
    content: toDoc(value, placeholders),
    editorProps: {
      attributes: {
        class:
          "min-h-56 px-3 py-2.5 text-sm/6 outline-none [&_p]:min-h-6 whitespace-pre-wrap",
        dir: "auto",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
    },
    onUpdate: ({ editor }) => onChange(templateText(editor)),
  });
}
