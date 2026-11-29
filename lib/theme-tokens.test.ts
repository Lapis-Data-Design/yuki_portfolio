import { describe, it, expect } from "../tests/test-utils";
import {
    FALLBACK_THEME,
    THEME_ROLES,
    isDarkColor,
    parseTokens,
    themeToStyle,
} from "./theme-tokens";

const WARM = { 
    background: "#E8DEC6",
    textPrimary: "#2B2119",
    accentPrimary: "#A6472B",
    accentSecondary: "#C08A2E",
    accentTertiary: "#5C6440",
    accentSoft: "#8C5A4E",
}

describe("parseToken", () => {
    it("returns a valid palette unchanged", () => {
        expect(parseTokens(WARM)).toEqual(WARM);
    });

    it("keeps only the six colors from a full DB row", () => {
        const row = { id: 1, name: "Darkroom warm", isActive: true, ...WARM };
        expect(parseTokens(row)).toEqual(WARM);
    });

    it("returns null for null or undefined input", () => {
        expect(parseTokens(null)).toBeNull();
        expect(parseTokens(undefined)).toBeNull();
    });

    it.each(THEME_ROLES)("returns null when %s is missing", (role) => {
        const { [role]: _omitted, ...rest } = WARM;
        expect(parseTokens(rest)).toBeNull();
    });

    it.each(["#8C5A4", "8C5A4E", "#8C5A4G", "rain-slick", 0x8c5a4e])(
        "returns null for the color %s",
        (value) => {
            expect(parseTokens({ ...WARM, accentSoft: value })).toBeNull();
        },
    );
});

describe("isDarkColor", () => {
    it("classifies the two known backgrounds", () => {
        expect(isDarkColor("#17140F")).toBe(true);
        expect(isDarkColor("#E8DEC6")).toBe(false);
    });
});

describe("themeToStyle", () => {
    it("writes one --theme-* variable per role", () => {
        const style = themeToStyle(WARM) as Record<string, string>;
        const vars = Object.keys(style).filter((k) => k.startsWith("--theme-"));
        expect(vars).toHaveLength(THEME_ROLES.length);
        expect(style["--theme-accent-secondary"]).toBe("#C08A2E")
        expect(style["--theme-text-primary"]).toBe("#2B2119")
    });

    it("sets color-scheme from the background", () => {
        expect(themeToStyle(FALLBACK_THEME).colorScheme).toBe("dark");
        expect(themeToStyle(WARM).colorScheme).toBe("light");
    });
});