"use client";

import {
  useCallback,
  useSyncExternalStore,
} from "react";

const STORAGE_KEY =
  "neuraone-chat-sidebar-collapsed";

const CHANGE_EVENT =
  "neuraone-chat-sidebar-change";

function getServerSnapshot() {
  return false;
}

function getSnapshot() {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    window.localStorage.getItem(
      STORAGE_KEY
    ) === "true"
  );
}

function subscribe(callback) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener(
    "storage",
    callback
  );
  window.addEventListener(
    CHANGE_EVENT,
    callback
  );

  return () => {
    window.removeEventListener(
      "storage",
      callback
    );
    window.removeEventListener(
      CHANGE_EVENT,
      callback
    );
  };
}

export default function useChatSidebarState() {
  const collapsed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const setCollapsed = useCallback(
    (nextValue) => {
      const next =
        typeof nextValue === "function"
          ? nextValue(getSnapshot())
          : nextValue;

      window.localStorage.setItem(
        STORAGE_KEY,
        String(Boolean(next))
      );
      window.dispatchEvent(
        new Event(CHANGE_EVENT)
      );
    },
    []
  );

  return [collapsed, setCollapsed];
}
