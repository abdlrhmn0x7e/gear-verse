import { toast } from "#lib/components/ui/toast/index.ts";

/** Writes text to the clipboard and toasts the outcome. `copied` stays true for two seconds, for a check icon. */
export class Clipboard {
  copied = $state(false);
  #timer: ReturnType<typeof setTimeout> | undefined;

  copy = async (text: string, messages: { success: string; error: string }) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.error(messages.error);
      return false;
    }
    toast.success(messages.success);
    this.copied = true;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => (this.copied = false), 2000);
    return true;
  };
}
