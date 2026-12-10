"use client";

import { useSyncExternalStore } from "react";
import { createSeedState } from "@/lib/hub/seed";
import {
  getOrSeedHubState,
  HUB_LOCAL_STORAGE_KEY,
} from "@/lib/hub/browser-store";
import type { HubState } from "@/lib/hub/types";

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener("chinasupply-hub-updated", handler);
  window.addEventListener("storage", (event) => {
    if (event.key === HUB_LOCAL_STORAGE_KEY) onStoreChange();
  });
  return () => {
    window.removeEventListener("chinasupply-hub-updated", handler);
  };
}

function getClientSnapshot(): HubState {
  return getOrSeedHubState();
}

function getServerSnapshot(): HubState {
  return createSeedState();
}

/** Hub business state persisted in browser localStorage (same pattern as listing draft). */
export function useHubState(): HubState {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
