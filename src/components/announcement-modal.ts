import { site } from "@/content/site";

function dismissKey(id: string): string {
  return `notaria:announcement-dismissed:${id}`;
}

function isDismissed(id: string): boolean {
  try {
    return localStorage.getItem(dismissKey(id)) === "dismissed";
  } catch {
    return false;
  }
}

function markDismissed(id: string): void {
  try {
    localStorage.setItem(dismissKey(id), "dismissed");
  } catch {
    // localStorage unavailable (private mode, blocked storage): ignore.
  }
}

function isExpired(activeUntil: string): boolean {
  const end = new Date(`${activeUntil}T23:59:59`);
  return Date.now() > end.getTime();
}

function highlightTimes(text: string): string {
  return text.replace(
    /\d{1,2}:\d{2}(?:\s?hrs?\.?)?/g,
    (match) =>
      `<strong class="font-semibold text-notice-ink">${match}</strong>`,
  );
}

function render(): string {
  const { id, title, body, closeLabel } = site.announcement;

  return `
    <div data-announcement data-announcement-id="${id}" class="fixed inset-0 z-50 grid place-items-center px-4 py-8">
      <button
        type="button"
        data-announcement-overlay
        tabindex="-1"
        aria-label="${closeLabel}"
        class="absolute inset-0 bg-dark/70"
      ></button>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-title"
        class="relative z-10 flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-card border border-line bg-surface shadow-xl"
      >
        <header class="flex items-start justify-between gap-4 border-b border-line-soft px-6 py-5">
          <h2 id="announcement-title" class="text-xl leading-tight text-ink md:text-2xl">${title}</h2>
          <button
            type="button"
            data-announcement-close
            class="inline-flex min-h-11 shrink-0 items-center rounded-[10px] bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark"
          >${closeLabel}</button>
        </header>
        <p class="overflow-auto whitespace-pre-line p-5 text-ink md:p-6">${highlightTimes(body)}</p>
      </div>
    </div>
  `;
}

export function mountAnnouncementModal(root: HTMLElement): void {
  const { id, activeUntil } = site.announcement;

  if (isExpired(activeUntil) || isDismissed(id)) return;

  const previouslyFocused = document.activeElement;
  root.innerHTML = render();

  const closeButton = root.querySelector<HTMLButtonElement>(
    "[data-announcement-close]",
  );

  const closeModal = (): void => {
    document.removeEventListener("keydown", handleKeydown);
    document.body.classList.remove("overflow-hidden");
    root.replaceChildren();
    markDismissed(id);
    if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
  };

  const handleKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      closeModal();
    } else if (event.key === "Tab") {
      event.preventDefault();
      closeButton?.focus();
    }
  };

  closeButton?.addEventListener("click", closeModal);
  root
    .querySelector("[data-announcement-overlay]")
    ?.addEventListener("click", closeModal);
  document.body.classList.add("overflow-hidden");
  document.addEventListener("keydown", handleKeydown);
  closeButton?.focus();
}
