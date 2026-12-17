// código nuevo edizon
export function previewRenderer() {
  const value = process.env.BUSTOS_PREVIEW_RENDER_ORIGIN ?? (
    process.env.BUSTOS_SITE_ENV !== "production" ? "http://127.0.0.1:3431" : undefined
  );
  const url = value && URL.parse(value);
  if (!url || url.origin !== value) return undefined;
  if (url.protocol === "https:" || (url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname))) {
    return url.origin;
  }
}
