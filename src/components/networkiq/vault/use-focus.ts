import { useSyncExternalStore } from "react";
import { focusById, type Focus, type FocusId } from "@/lib/playbooks";

/** The chosen focus is a browser preference, like the theme. It is not account or vault data. */
const KEY = "niq-focus";
const EVENT = "niq-focus-change";

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setFocus(id: FocusId | null) {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    /* Private windows can block storage; the choice then lasts only until reload. */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useFocus(): Focus | null {
  const id = useSyncExternalStore(subscribe, read, () => null);
  return focusById(id);
}
