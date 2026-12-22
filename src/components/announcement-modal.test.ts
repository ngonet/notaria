import { site } from "@/content/site";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountAnnouncementModal } from "./announcement-modal";

const { id, title, body, closeLabel, activeUntil } = site.announcement;
const dismissalKey = `notaria:announcement-dismissed:${id}`;
const lastActiveSecond = new Date(`${activeUntil}T23:59:59`);

function pressKey(key: string, shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key,
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  document.activeElement?.dispatchEvent(event);
  return event;
}

describe("announcement modal", () => {
  let root: HTMLElement;
  let previouslyFocused: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(lastActiveSecond);
    localStorage.clear();
    root = document.createElement("div");
    previouslyFocused = document.createElement("button");
    document.body.append(previouslyFocused, root);
    previouslyFocused.focus();
  });

  afterEach(() => {
    pressKey("Escape");
    document.body.replaceChildren();
    document.body.classList.remove("overflow-hidden");
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
  });

  it("opens on mount with the announcement title, body and close label", () => {
    mountAnnouncementModal(root);

    const dialog = root.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    const titleId = dialog?.getAttribute("aria-labelledby");
    expect(dialog?.querySelector(`[id="${titleId}"]`)?.textContent).toBe(title);
    expect(dialog?.textContent).toContain(body);
    expect(dialog?.querySelector("button")?.textContent?.trim()).toBe(
      closeLabel,
    );
    expect(document.body.classList.contains("overflow-hidden")).toBe(true);
  });

  it("focuses the close button and keeps Tab and Shift+Tab inside the dialog", () => {
    mountAnnouncementModal(root);

    const closeButton = root.querySelector('[role="dialog"] button');
    expect(document.activeElement).toBe(closeButton);
    for (const shiftKey of [false, true]) {
      expect(pressKey("Tab", shiftKey).defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(closeButton);
    }
  });

  it.each(["button", "overlay", "Escape"])(
    "closes with %s and persists dismissal",
    (method) => {
      mountAnnouncementModal(root);

      if (method === "Escape") {
        pressKey("Escape");
      } else {
        const selector =
          method === "button"
            ? "[data-announcement-close]"
            : "[data-announcement-overlay]";
        root.querySelector<HTMLButtonElement>(selector)?.click();
      }

      expect(root.childElementCount).toBe(0);
      expect(document.body.classList.contains("overflow-hidden")).toBe(false);
      expect(document.activeElement).toBe(previouslyFocused);
      expect(localStorage.getItem(dismissalKey)).toBe("dismissed");

      localStorage.removeItem(dismissalKey);
      pressKey("Escape");
      expect(localStorage.getItem(dismissalKey)).toBeNull();
    },
  );

  it("does not render an already dismissed announcement", () => {
    localStorage.setItem(dismissalKey, "dismissed");

    mountAnnouncementModal(root);

    expect(root.childElementCount).toBe(0);
  });

  it("does not render after the last active second in local time", () => {
    vi.setSystemTime(lastActiveSecond.getTime() + 1000);

    mountAnnouncementModal(root);

    expect(root.childElementCount).toBe(0);
  });

  it("opens and closes when storage is blocked", () => {
    const blocked = () => {
      throw new DOMException("Storage is blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);

    mountAnnouncementModal(root);

    expect(root.querySelector('[role="dialog"]')).not.toBeNull();
    pressKey("Escape");
    expect(root.childElementCount).toBe(0);
  });
});
