import { touchFirst } from "../core/device";

/**
 * Opening something on the desktop (an icon, a folder, a buddy, a file): a double click, as on Windows; on a
 * phone, one tap. A double tap is easy to miss, nothing on a phone says one is needed, and older iPhones'
 * Safari didn't always pass one on to the page.
 */
export function onOpen(el: Element, open: () => void) {
  el.addEventListener(touchFirst ? "click" : "dblclick", open);
}
