import { describe, expect, it } from "vitest";

import { adminIconPath, logoPathFromUrl } from "./logo-paths";

describe("logo paths", () => {
  it("reads the branding path from a signed url", () => {
    expect(logoPathFromUrl("https://x.co/storage/v1/object/sign/product-images/branding/logo-1.png?token=a")).toBe("branding/logo-1.png");
  });
  it("rejects paths outside branding", () => {
    expect(logoPathFromUrl("https://x.co/storage/v1/object/sign/product-images/products/a.png?token=a")).toBeNull();
    expect(logoPathFromUrl("https://x.co/storage/v1/object/sign/product-images/branding%2F..%2Fx.png")).toBeNull();
  });
  it("derives the admin icon path", () => {
    expect(adminIconPath("branding/logo-1.png")).toBe("branding/logo-1-admin.png");
  });
});
