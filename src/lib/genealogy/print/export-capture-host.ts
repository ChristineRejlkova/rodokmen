const EXPORT_BACKGROUND = "#FBF9F5";

export async function createExportCaptureHost(
  preparedElement: HTMLElement,
  width: number,
  height: number,
): Promise<{ root: HTMLElement; dispose: () => void }> {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = [
    "position:fixed",
    "left:0",
    "top:0",
    `width:${width}px`,
    `height:${height}px`,
    "border:0",
    "visibility:hidden",
    "pointer-events:none",
    "z-index:-1",
  ].join(";");

  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;

  if (!doc || !win) {
    iframe.remove();
    throw new Error("Nepodařilo se vytvořit exportní iframe.");
  }

  doc.open();
  doc.write(
    '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>',
  );
  doc.close();

  doc.documentElement.style.margin = "0";
  doc.documentElement.style.padding = "0";
  doc.documentElement.style.backgroundColor = EXPORT_BACKGROUND;
  doc.body.style.margin = "0";
  doc.body.style.padding = "0";
  doc.body.style.backgroundColor = EXPORT_BACKGROUND;
  doc.body.style.width = `${width}px`;
  doc.body.style.height = `${height}px`;
  doc.body.style.overflow = "hidden";

  const clone = preparedElement.cloneNode(true) as HTMLElement;
  clone.style.position = "relative";
  clone.style.left = "0";
  clone.style.top = "0";
  clone.style.margin = "0";
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;
  clone.style.visibility = "visible";
  clone.style.backgroundColor = EXPORT_BACKGROUND;
  clone.removeAttribute("class");

  doc.body.appendChild(clone);

  await waitForImages(clone);
  await settleLayout(win);

  return {
    root: clone,
    dispose: () => {
      iframe.remove();
    },
  };
}

async function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll("img"));

  await Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }

          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  );
}

async function settleLayout(win: Window): Promise<void> {
  await new Promise<void>((resolve) => {
    win.requestAnimationFrame(() => {
      win.requestAnimationFrame(() => resolve());
    });
  });
}
