import { describe, expect, it } from "vitest";

import { DRIP_STYLES, MAX_DRIP_BYTES, normalizeDripStyle, validateDripFile } from "./drip";

describe("chocolate drip designs", () => {
  it("offers the four predefined admin choices", () => {
    expect(DRIP_STYLES.map((style) => style.value)).toEqual(["organico", "definidas", "ondas", "sutiles"]);
  });

  it("accepts transparent PNG and SVG files up to 300 KB", () => {
    expect(validateDripFile({ name: "borde.png", type: "image/png", size: MAX_DRIP_BYTES })).toBeNull();
    expect(validateDripFile({ name: "borde.svg", type: "image/svg+xml", size: 1000 })).toBeNull();
  });

  it("rejects JPG and files over 300 KB", () => {
    expect(validateDripFile({ name: "borde.jpg", type: "image/jpeg", size: 1000 })).toMatch("PNG");
    expect(validateDripFile({ name: "borde.png", type: "image/png", size: MAX_DRIP_BYTES + 1 })).toMatch("300 KB");
  });

  it("falls back to the classic design for an unknown saved value", () => {
    expect(normalizeDripStyle("desconocido")).toBe("organico");
    expect(normalizeDripStyle("personalizado")).toBe("personalizado");
  });
});
