import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db/client";
import { themePalettes } from "@/db/schema";
import { requireOwnerOrAdmin } from "@/lib/auth";
import { updateTag } from "next/cache";
import { activatePalette } from "@/lib/actions/theme";
import { FALLBACK_THEME, THEME_CACHE_TAG } from "@/lib/theme-tokens";
import test from "node:test";

vi.mock("@/lib/auth", () => ({ requireOwnerOrAdmin: vi.fn(async () => {}) }));

vi.mock("next/cache", () => ({ updateTag: vi.fn() }));

const SEEDED_ACTIVE = "Night City";
const TEST_PALETTE = "Integration test palette";
const UNKNOWN_ID = 2147483647;

let testPaletteId: number;

async function activeNames(): Promise<string[]> {
    const rows = await db
        .select({ name: themePalettes.name })
        .from(themePalettes)
        .where(eq(themePalettes.isActive, true));
    return rows.map((row) => row.name);
}

async function restorePalettes(): Promise<void> {
    await db.batch([
        db.delete(themePalettes).where(eq(themePalettes.name, TEST_PALETTE)),
        db
            .update(themePalettes)
            .set({ isActive: false })
            .where(and(eq(themePalettes.isActive, true), ne(themePalettes.name, SEEDED_ACTIVE))),
        db
            .update(themePalettes)
            .set({ isActive: true })
            .where(eq(themePalettes.name, SEEDED_ACTIVE)),
    ]);
}

beforeEach(async () => {
    await restorePalettes();
    expect(await activeNames(), `seed the test branch: npm run seed:palettes:test`).toEqual([SEEDED_ACTIVE]);

    const [row] = await db
        .insert(themePalettes)
        .values({ name: TEST_PALETTE, ...FALLBACK_THEME, isActive: false })
        .returning({ id: themePalettes.id });
    
    testPaletteId = row.id;

    vi.mocked(updateTag).mockClear();
    vi.mocked(requireOwnerOrAdmin).mockClear();
});

afterAll(async () => {
    await restorePalettes();
});

describe("activatePalette", () => {
    it("makes the given palette the only active one", async () => {
        await activatePalette(testPaletteId);

        expect(await activeNames()).toEqual([TEST_PALETTE]);
        expect(requireOwnerOrAdmin).toHaveBeenCalledOnce();
        expect(updateTag).toHaveBeenCalledExactlyOnceWith(THEME_CACHE_TAG);
    });

    it("keeps the active palette active when it is activated again", async () => {
        const [seeded] = await db
            .select({ id: themePalettes.id})
            .from(themePalettes)
            .where(eq(themePalettes.name, SEEDED_ACTIVE));

        await activatePalette(seeded.id);

        expect(await activeNames()).toEqual([SEEDED_ACTIVE]);
    });

    it("refuses an unknown id and leaves the active palette alone", async () => {
        await expect(activatePalette(UNKNOWN_ID)).rejects.toThrow(`Palette ${UNKNOWN_ID} not found`);

        expect(await activeNames()).toEqual([SEEDED_ACTIVE]);
        expect(updateTag).not.toHaveBeenCalled();
    });

    it("changes nothing when the gate refuses", async () => {
        vi.mocked(requireOwnerOrAdmin).mockRejectedValueOnce(new Error("NEXT_REDIRECT"));

        await expect(activatePalette(testPaletteId)).rejects.toThrow("NEXT_REDIRECT");

        expect(await activeNames()).toEqual([SEEDED_ACTIVE]);
        expect(updateTag).not.toHaveBeenCalled();
    });
});