type OfflineState = "ready" | "unsupported" | "error" | "update";
function report(state: OfflineState, message: string): void {
  window.dispatchEvent(
    new CustomEvent("rndm-offline", { detail: { state, message } }),
  );
}
let started = false;
export function registerOffline(): void {
  if (!import.meta.env.PROD || started) return;
  // The native desktop shell serves the bundle from local disk; the service
  // worker cache would only add staleness across app updates.
  if ((window as unknown as { __RNDM_DESKTOP__?: boolean }).__RNDM_DESKTOP__)
    return;
  started = true;
  if (!("serviceWorker" in navigator) || !window.isSecureContext) {
    report(
      "unsupported",
      "Offline app installation is unavailable in this browser context.",
    );
    return;
  }
  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      const waiting = () =>
        report(
          "update",
          "An update is ready. Save your work and close all app tabs to apply it.",
        );
      if (registration.waiting) waiting();
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (
            worker.state === "installed" &&
            navigator.serviceWorker.controller
          )
            waiting();
          if (worker.state === "redundant")
            report(
              "error",
              "Offline installation failed; existing saved work is unchanged.",
            );
        });
      });
      await navigator.serviceWorker.ready;
      report(
        "ready",
        "App shell is available offline. Keep independent backups of saved work.",
      );
    } catch (error) {
      report(
        "error",
        error instanceof Error ? error.message : "Offline installation failed.",
      );
    }
  };
  if (document.readyState === "complete") void register();
  else window.addEventListener("load", () => void register(), { once: true });
}

/** Call only from an explicit user action; denial is not an application failure. */
export async function requestPersistentStorage(): Promise<boolean> {
  return navigator.storage?.persist ? navigator.storage.persist() : false;
}
export async function estimateStorage(): Promise<StorageEstimate | undefined> {
  return navigator.storage?.estimate ? navigator.storage.estimate() : undefined;
}
