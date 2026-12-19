// Lets any part of the page open the chat, optionally with a question typed into the box
// (never sent for the visitor). The chat code is only downloaded on first use, so the event
// goes through this small module instead of straight to the component.

const bus = new EventTarget();
const EVENT = 'open-chat';

/** @param {{ draft?: string }} [detail] draft: text to put in the message box */
export function openChat(detail = {}) {
  bus.dispatchEvent(new CustomEvent(EVENT, { detail }));
}

/** Calls handler(detail) for every openChat(). Returns a function that stops listening. */
export function onOpenChat(handler) {
  const listener = (event) => handler(event.detail ?? {});
  bus.addEventListener(EVENT, listener);
  return () => bus.removeEventListener(EVENT, listener);
}
