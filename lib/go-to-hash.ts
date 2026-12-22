/**
 * Moves to a part of the page we are on, as a `#link` does. The router skips history entries it didn't make, so
 * going Back to one would change the address and leave the wrong page on screen: the new entry takes over the
 * router's state from the current one.
 */
export function goToHash(hash: string) {
  const { state } = window.history;
  const same = hash === window.location.hash;
  window.location.hash = hash;
  window.history.replaceState(state, "");
  // The browser stays quiet when the hash is the same, but the part may have been folded away since.
  if (same) window.dispatchEvent(new HashChangeEvent("hashchange"));
}
