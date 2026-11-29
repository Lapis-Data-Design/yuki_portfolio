import type { Locator } from "@playwright/test";

export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1280, height: 800 };

export async function box(locator: Locator) {
    const b = await locator.boundingBox();
    if (!b) throw new Error("element has no bounding box (is it hidden?)");
    return b;
}