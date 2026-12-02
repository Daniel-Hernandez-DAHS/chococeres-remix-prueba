/** Storage path of the logo inside product-images, only for files under branding/. */
export function logoPathFromUrl(url: string | null): string | null {
  const raw = url?.match(/\/object\/sign\/product-images\/([^?]+)/)?.[1];
  if (!raw) return null;
  const path = decodeURIComponent(raw);
  return /^branding\/[A-Za-z0-9._-]+$/.test(path) ? path : null;
}

/** The admin-app icon (logo + "A" badge) is saved next to the logo. */
export function adminIconPath(logoPath: string): string {
  return logoPath.replace(/\.[A-Za-z0-9]+$/, "") + "-admin.png";
}
