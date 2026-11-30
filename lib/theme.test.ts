import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { getActivePaletteName, getTheme } from "./theme";
import { FALLBACK_THEME } from "./theme-tokens";
import { cache } from "react";

const query = vi.hoisted(() => ({
    rows: [] as unknown[],
    error: null as Error | null,
}));

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));

vi.mock("@/db/client", () => {
    const chain = {
        from: () => chain,
        where: () => chain,
        limit: async () => {
            if (query.error) throw query.error;
            return query.rows;
        },
    };
    return { db: { select: () => chain }};
});

const ACTIVE_ROW = { 
    id: 1,
    name: "Night City",
    isActive: true,
    ...FALLBACK_THEME,
    createdAt: new Date(),
    updatedAt: new Date(),
};

const BAD_COLOR_ROW = { ...ACTIVE_ROW, name: "Broken", accentSoft: "rain-slick" };

beforeEach(() => {
    query.rows = [];
    query.error = null;
    vi.clearAllMocks();
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("getActivePaletteName", () => {
    it("returns the active palette's name and caches it for good", async () => {
        query.rows = [ACTIVE_ROW];
        expect(await getActivePaletteName()).toBe("Night City");
        expect(cacheLife).toHaveBeenCalledWith("max");
    });

    it("returns null when no palette is active", async () => {
        expect(await getActivePaletteName()).toBeNull();
        expect(cacheLife).toHaveBeenCalledWith("minutes");
    });

    it("returns null when the active palette has an invalid color", async () => {
        query.rows = [BAD_COLOR_ROW];
        expect(await getActivePaletteName()).toBeNull();
        expect(cacheLife).toHaveBeenCalledWith("minutes");
    });

    it("returns null when the query fails", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        query.error = new Error("connection refused");
        expect(await getActivePaletteName()).toBeNull();
        expect(cacheLife).toHaveBeenCalledWith("minutes");
    });
});

describe("getTheme", () => {
    it("returns the active palette's colors and caches them for good", async () => {
        query.rows = [{ ...ACTIVE_ROW, accentSoft: "#7E8c94" }];
        expect(await getTheme()).toEqual({ ...FALLBACK_THEME, accentSoft: "#7E8c94" });
        expect(cacheLife).toHaveBeenCalledWith("max");
    });

    it("falls back briefly when no palette is active", async () => {
        expect(await getTheme()).toEqual(FALLBACK_THEME);
        expect(cacheLife).toHaveBeenCalledWith("minutes");
    });

    it("falls back briefly when the query fails", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        query.error = new Error("connection refused");
        expect(await getTheme()).toEqual(FALLBACK_THEME);
        expect(cacheLife).toHaveBeenCalledWith("minutes");
    })

    it("falls back briefly when the active palette has an invalid color", async () => {
        query.rows = [BAD_COLOR_ROW];
        expect(await getTheme()).toEqual(FALLBACK_THEME);
        expect(cacheLife).toHaveBeenCalledWith("minutes");
        expect(cacheLife).not.toHaveBeenCalledWith("max");
    });
});