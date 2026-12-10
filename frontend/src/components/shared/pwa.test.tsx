import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OfflineBanner } from "./OfflineBanner";
import { UpdateBanner } from "./UpdateBanner";
import { InstallPrompt } from "./InstallPrompt";
import { INSTALL_DISMISSED_KEY } from "../../hooks/useInstallPrompt";
import { useShieldStore } from "../../store/shield";

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { value, configurable: true });
}

function makeInstallEvent(outcome: "accepted" | "dismissed") {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  Object.assign(event, {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome }),
  });
  return event;
}

beforeEach(() => {
  localStorage.clear();
  setOnline(true);
  useShieldStore.setState({ hasCompletedFirstScan: false, scanOffline: false });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("OfflineBanner (§8.2)", () => {
  it("appears on the offline event and disappears when back online", async () => {
    render(<OfflineBanner />);
    expect(screen.queryByText(/You're offline/)).not.toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(await screen.findByText(/ML analysis still works/)).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => {
      expect(screen.queryByText(/ML analysis still works/)).not.toBeInTheDocument();
    });
  });
});

describe("UpdateBanner (§8.2)", () => {
  type Listener = () => void;
  let fire: Listener | null = null;

  function mockServiceWorker(controller: object | null) {
    fire = null;
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        controller,
        addEventListener: (_type: string, cb: Listener) => {
          fire = cb;
        },
        removeEventListener: vi.fn(),
      },
    });
  }

  it("ignores the first controllerchange when no controller existed", () => {
    mockServiceWorker(null);
    render(<UpdateBanner />);
    act(() => fire?.());
    expect(screen.queryByText(/SHIELD updated/)).not.toBeInTheDocument();

    // A later change is a real update.
    act(() => fire?.());
    expect(screen.getByText(/SHIELD updated/)).toBeInTheDocument();
  });

  it("shows immediately when an update replaces an existing controller", () => {
    mockServiceWorker({ state: "activated" });
    render(<UpdateBanner />);
    act(() => fire?.());
    expect(screen.getByText(/SHIELD updated/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /refresh/i })).toBeInTheDocument();
  });

  it("renders nothing when service workers are unsupported", () => {
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: undefined });
    const { container } = render(<UpdateBanner />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("InstallPrompt (§8.3)", () => {
  it("stays hidden until the first scan completes", async () => {
    render(<InstallPrompt />);
    act(() => {
      window.dispatchEvent(makeInstallEvent("accepted"));
    });
    expect(screen.queryByText(/Add SHIELD to your home screen/)).not.toBeInTheDocument();
  });

  it("prompts after the first scan once beforeinstallprompt fires", async () => {
    useShieldStore.setState({ hasCompletedFirstScan: true });
    render(<InstallPrompt />);
    act(() => {
      window.dispatchEvent(makeInstallEvent("accepted"));
    });
    expect(await screen.findByText(/Add SHIELD to your home screen/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /install/i }));
    expect(await screen.findByText(/SHIELD installed/)).toBeInTheDocument();
  });

  it("hides after a dismissed native prompt", async () => {
    useShieldStore.setState({ hasCompletedFirstScan: true });
    render(<InstallPrompt />);
    act(() => {
      window.dispatchEvent(makeInstallEvent("dismissed"));
    });
    const button = await screen.findByRole("button", { name: /install/i });
    await userEvent.click(button);
    await waitFor(() => {
      expect(screen.queryByText(/Add SHIELD to your home screen/)).not.toBeInTheDocument();
    });
  });

  it("shows the iOS instructions on iOS Safari", async () => {
    useShieldStore.setState({ hasCompletedFirstScan: true });
    const ua = navigator.userAgent;
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
    });

    try {
      render(<InstallPrompt />);
      expect(await screen.findByText(/Install SHIELD on iPhone/)).toBeInTheDocument();
      expect(screen.getByText(/Tap the Share button/)).toBeInTheDocument();
      expect(screen.getByText(/Add to Home Screen/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /got it/i })).toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, "userAgent", { configurable: true, value: ua });
    }
  });

  it("persists 'don't show again' and stays hidden on the next mount", async () => {
    useShieldStore.setState({ hasCompletedFirstScan: true });
    const { unmount } = render(<InstallPrompt />);
    act(() => {
      window.dispatchEvent(makeInstallEvent("accepted"));
    });
    await screen.findByText(/Add SHIELD to your home screen/);

    await userEvent.click(screen.getByRole("button", { name: /don't show again/i }));
    expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBe("true");
    await waitFor(() => {
      expect(screen.queryByText(/Add SHIELD to your home screen/)).not.toBeInTheDocument();
    });

    unmount();
    render(<InstallPrompt />);
    act(() => {
      window.dispatchEvent(makeInstallEvent("accepted"));
    });
    expect(screen.queryByText(/Add SHIELD to your home screen/)).not.toBeInTheDocument();
  });
});

describe("store first-scan flag (§8.3)", () => {
  it("flips on a successful scan and survives clearScan", () => {
    const store = useShieldStore.getState();
    expect(useShieldStore.getState().hasCompletedFirstScan).toBe(false);

    store.setScanResult({
      score: 40,
      verdict: "suspicious",
      confidence: 80,
      explanation: "test",
      redFlags: [],
      actionSteps: [],
      category: "none",
      layerScores: { onDeviceRf: 40, ragMatch: 40, llm: 40, finalWeighted: 40 },
    });
    expect(useShieldStore.getState().hasCompletedFirstScan).toBe(true);

    useShieldStore.getState().clearScan();
    expect(useShieldStore.getState().hasCompletedFirstScan).toBe(true);
    expect(useShieldStore.getState().scanOffline).toBe(false);
  });
});
