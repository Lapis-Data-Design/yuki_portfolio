import { expect, test, type Locator, type Page } from "@playwright/test";
import { PUBLIC_NAV, SITE } from "@/lib/site";
import { PHONE, DESKTOP, box } from "../fixtures/layout";

async function headerBoxes(page: Page) {
    const nav = page.getByRole("navigation", { name: "Main" });
    const links = [];

    for (const item of PUBLIC_NAV) {
        links.push(await box(nav.getByRole("link", { name: item.label, exact: true })));
    }
    return {
        logo: await box(page.getByRole("link", { name: `${SITE.name}, home` })),
        links,
    };
}

test.describe("public header", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/");
    });

    test.describe("on a phone", () => {
        test.use({ viewport: PHONE });

        test("puts the nav on its own line below the logo, starting at the logo's left edge", async ({ page }) => {
            const { logo, links } = await headerBoxes(page);

            expect(links[0].y).toBeGreaterThanOrEqual(logo.y + logo.height);
            expect(Math.abs(links[0].x - logo.x)).toBeLessThanOrEqual(1);
        });

        test("keeps all the links on one line", async ({ page }) => {
            const { links } = await headerBoxes(page);
            
            for (const link of links) {
                expect(Math.abs(link.y - links[0].y)).toBeLessThanOrEqual(1);
            }
        });

        test("shows every link inside the viewport", async ({ page }) => {
            const { links } = await headerBoxes(page);

            for (const link of links) {
                expect(link.x).toBeGreaterThanOrEqual(0);
                expect(link.x + link.width).toBeLessThanOrEqual(PHONE.width);
            }
        });
    });

    test.describe("on a desktop", () => {
        test.use({ viewport: DESKTOP });

        test("keeps the logo and the nav on one row", async ({ page }) => {
            const {logo, links } = await headerBoxes(page);

            for(const link of links) {
                expect(link.x).toBeGreaterThan(logo.x + logo.width);
                expect(link.y).toBeLessThan(logo.y + logo.height);
                expect(link.y + link.height).toBeGreaterThan(logo.y);
            }
        });
    })
});