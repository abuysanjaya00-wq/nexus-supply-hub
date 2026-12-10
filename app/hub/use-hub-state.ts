"use client";

import { useSyncExternalStore } from "react";
import {
  getOrSeedHubState,
  HUB_LOCAL_STORAGE_KEY,
  HUB_SERVER_SNAPSHOT,
} from "@/lib/hub/browser-store";
import type { HubState } from "@/lib/hub/types";

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const onUpdate = () => onStoreChange();
  const onStorage = (event: StorageEvent) => {
    if (event.key === HUB_LOCAL_STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("chinasupply-hub-updated", onUpdate);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener("chinasupply-hub-updated", onUpdate);
    window.removeEventListener("storage", onStorage);
  };
}

function getClientSnapshot(): HubState {
  return getOrSeedHubState();
}

function getServerSnapshot(): HubState {
  return HUB_SERVER_SNAPSHOT;
}

/** Hub business state persisted in browser localStorage (same pattern as listing draft). */
export function useHubState(): HubState {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
