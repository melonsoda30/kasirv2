export function versionImageUrl(source: string, version?: number) {
  if (!source || !version) return source;
  try {
    const url = new URL(source);
    if (url.protocol !== "http:" && url.protocol !== "https:") return source;
    url.searchParams.set("kasir_v", String(version));
    return url.href;
  } catch {
    return source;
  }
}
