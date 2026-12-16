import assert from "node:assert/strict";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { fixtures as ENTRIES } from "../lib/fixtures.js";

import { censor, hasLink } from "../lib/community-filter.mjs";

assert.equal(censor("@SH1T_42, fuck123!"), "@****_42, ****123!");
assert.equal(censor("F\u200BuCk and shít"), "***** and ****");
assert.equal(censor("Classical Scunthorpe, Dickson, 你好"), "Classical Scunthorpe, Dickson, 你好");
assert.equal(censor("No matching words."), "No matching words.");

assert.equal(censor("@Pussy: pussy! Pu$$y_42 pussies"), "@*****: *****! *****_42 *******");
assert.equal(censor("pussycat"), "pussycat");

for (const link of ["https://example.com", "www.test.org", "bit.ly/abc", "example [dot] com",
  "example。com", "例子.中国", "127.0.0.1", "a\u200bb.co", "[title](https://example.com)"]) {
  assert.ok(hasLink(link), link);
}
for (const text of ["@Reader", "Dr. Smith", "3.14", "Nice. Thanks!", "Wait... what?"]) {
  assert.ok(!hasLink(text), text);
}

import { publicationCatalog } from "../lib/publications.js";

const urls = publicationCatalog(["House Of God", "House of God!", "The Bison", "Café’s End", "Story 12"].map(
  (title, i) => ({ fields: { title, translatedTitle: "Otro" }, number: 12+i, file: "story-"+(12+i) })
).reverse());
assert.deepEqual(urls.map(x => x.slug), ["house-of-god", "house-of-god-2", "the-bison-2", "cafes-end", "story-12-story"]);
assert.equal(urls[0].file, "story-12");

const slugs = ENTRIES.map(entry => entry.file);
const legacySlugs = ["the-lights","now-boarding","sunset-by-the-sea","room-537","weeping-angel","the-arrival","ashes-to-ashes","black-chariot","can-you-see-the-light","the-bison","nothing-but-the-truth"];
assert.deepEqual(slugs.slice(0, legacySlugs.length), legacySlugs, "Preserve historical story numbering");

const base = "http://127.0.0.1:3000";
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const errors = [];
page.on("pageerror", error => errors.push(error.message));
// Never contact production services or external translation scripts.
await context.route("**/*", async route => {
  const url = new URL(route.request().url());
  if (url.origin === base) return route.continue();
  if (url.hostname === "example.invalid") {
    return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  }
  return route.abort();
});
async function visit(path) {
  const response = await page.goto(base + path);
  assert.ok(response?.ok(), path);
  // Wait for React to move streamed segments out of temporary hidden containers.
  await page.waitForFunction(() => !document.querySelector('div[hidden][id^="S:"]'));
}
try {
  for (const path of ["/", "/gallery", "/stories/the-lights", "/profile", "/admin", "/auth/callback"]) {
    const response = await context.request.get(base + path, { maxRedirects: 0 });
    assert.equal(response.status(), path === "/auth/callback" ? 307 : 200, path);
    const headers = response.headers();
    assert.equal(headers["x-content-type-options"], "nosniff", path);
    assert.equal(headers["x-frame-options"], "DENY", path);
    assert.equal(headers["referrer-policy"], "strict-origin-when-cross-origin", path);
    assert.equal(headers["permissions-policy"], "camera=(), microphone=(), geolocation=()", path);
    assert.match(headers["content-security-policy-report-only"] ?? "", /frame-ancestors 'none'/, path);
    assert.match(headers["content-security-policy-report-only"] ?? "", /object-src 'none'/, path);
    assert.equal(headers["x-powered-by"], undefined, path);
    console.log("PASS security headers:", path);
  }
  await visit("/");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement?.className), "skip-link");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "main-content");
  assert.equal(await page.locator("#nav-home").getAttribute("aria-current"), "page");
  assert.equal(await page.locator("#prints").count(), 0, "No gallery on About");
  const iconPaths = await page.locator('link[rel="icon"]').evaluateAll(nodes =>
    nodes.map(node => new URL(node.href).pathname));
  assert.ok(iconPaths.includes("/favicon.ico") || iconPaths.includes("/dandelion-96.png"));
  for (const icon of iconPaths) assert.equal((await context.request.get(base + icon)).status(), 200);
  const bloom = page.locator(".blossom");
  await bloom.focus();
  await page.keyboard.press("Enter");
  const suggestion = page.locator(".suggestion a");
  const firstPick = await suggestion.getAttribute("href");
  assert.ok(slugs.some(slug => firstPick === "/stories/" + slug));
  await bloom.click();
  assert.notEqual(await suggestion.getAttribute("href"), firstPick);
  await page.locator("#nav-gallery").click();
  await page.waitForURL(base + "/gallery");
  assert.equal(await page.locator("#nav-gallery").getAttribute("aria-current"), "page");
  const textRequests = [];
  const recordTextRequest = request => {
    if (/\/stories\/[^/]+\.txt$/.test(new URL(request.url()).pathname)) textRequests.push(request.url());
  };
  page.on("request", recordTextRequest);
  await visit("/gallery");
  await page.waitForFunction(() => document.querySelectorAll("#gsearch").length === 1 && document.querySelector("#gsearch").offsetWidth > 0);
  const cards = page.locator('#prints a.card');
  const counts = await cards.locator("small").allTextContents();
  assert.equal(counts.length, ENTRIES.length);
  assert.equal(await cards.count(), ENTRIES.length);
  const hrefs = await cards.evaluateAll(elements => elements.map(el => el.getAttribute("href")));
  assert.deepEqual(hrefs.sort(), slugs.map(slug => "/stories/" + slug).sort());
  for (const category of ["fiction", "nonfiction"]) {
    assert.equal(await page.locator(`#prints a.card[data-category="${category}"]`).count(), ENTRIES.filter(entry => entry.category === category).length);
  }
  assert.ok(counts.every(text => /\bWords:\s*[1-9][\d,]*\b/i.test(text)), JSON.stringify(counts));
  for (const thumbnail of await cards.locator("img").all()) {
    await thumbnail.scrollIntoViewIfNeeded();
    assert.ok(await thumbnail.evaluate(async img => { await img.decode(); return img.naturalWidth > 0 && new URL(img.currentSrc).pathname === "/_next/image"; }), "Gallery thumbnail must load through image optimization");
  }
  await page.locator("#gsort").selectOption("old");
  assert.equal(await page.locator(".transport").count(), 0);
  await page.locator("#gcategory").selectOption("fiction");
  assert.equal(await cards.count(), ENTRIES.filter(e => e.category === "fiction").length);
  await page.locator("#gcategory").selectOption("all");
  await page.locator('#prints a.card').first().focus();
  await page.keyboard.press("End");
  await page.waitForFunction(() => document.activeElement === document.querySelector("#prints").lastElementChild);
  await page.locator("#gsearch").fill("no story has this exact title 987");
  await page.locator("#gallery .empty").waitFor();
  assert.equal(await cards.count(), 0);
  await page.locator("#gsearch").fill("the bison");
  await page.locator('a.card[href="/stories/the-bison"]').waitFor();
  await page.locator("#count").filter({ hasText: new RegExp(`\\d+ of ${ENTRIES.length} stories`) }).waitFor();
  assert.ok(await cards.count() < ENTRIES.length, "Search should filter the catalog");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.locator("#count").filter({ hasText: `Stories so far: ${ENTRIES.length}` }).waitFor();
  assert.deepEqual(textRequests, [], "Gallery should not fetch original story text");
  page.off("request", recordTextRequest);
  const origin = "https://www.pictureonethousandwords.com";
  const publicPaths = ["/", "/gallery", "/privacy", "/terms", ...slugs.map(slug => "/stories/" + slug)];
  const sitemap = await context.request.get(base + "/sitemap.xml");
  assert.equal(sitemap.status(), 200);
  const xml = await sitemap.text();
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(locations.sort(), publicPaths.map(path => origin + path).sort());
  const robots = await context.request.get(base + "/robots.txt");
  assert.equal(robots.status(), 200);
  assert.match(await robots.text(), /Disallow:\s*\//);
  for (const path of [...publicPaths, "/profile", "/admin"]) {
    await visit(path);
    const directives = await page.locator('meta[name="robots"]').getAttribute("content");
    assert.match(directives ?? "", /\bnoindex\b/, path);
    if (publicPaths.includes(path)) {
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      assert.ok(canonical, path);
      assert.equal(new URL(canonical).href, new URL(origin + path).href, path);
    }
    if (path.startsWith("/stories/")) {
      assert.equal(await page.locator('meta[property="og:type"]').getAttribute("content"), "article", path);
      assert.ok((await page.locator('meta[property="og:image"]').getAttribute("content"))?.startsWith(origin + "/"), path);
      assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute("content"), "summary_large_image", path);
    }
    if (path === "/" || path.startsWith("/stories/")) {
      const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      assert.equal(data["@context"], "https://schema.org", path);
      assert.equal(data["@type"], path === "/" ? "WebSite" : "CreativeWork", path);
      assert.equal(data.url, origin + path, path);
      assert.ok(data.name, path);
      if (path !== "/") {
        assert.ok(data.author?.name, path);
        assert.ok(data.image?.startsWith(origin + "/"), path);
      }
    }
    console.log("PASS SEO:", path);
  }
  console.log("PASS sitemap and preview robots");
  await page.setViewportSize({ width: 1360, height: 870 });
  for (const slug of slugs) {
    await visit("/stories/" + slug);
    await page.locator("#story p").first().waitFor();
    assert.ok((await page.locator("#story").innerText()).length > 100, slug);
    assert.ok(await page.locator("#pic").evaluate(img => img.complete && img.naturalWidth > 0).catch(() => false) || await page.locator("#pic").evaluate(img => img.decode().then(() => true)), slug);
    assert.ok(await page.locator("#pic").evaluate(img => new URL(img.currentSrc).pathname === "/_next/image" && img.width > 0 && img.height > 0), slug);
    assert.ok(await page.locator("#pic").evaluate(img => img.offsetWidth <= 600 && img.offsetHeight <= 620 && img.offsetWidth * img.offsetHeight >= 195000 && parseFloat(getComputedStyle(img).borderTopWidth) > 0));
    assert.ok(await page.locator("#pic").evaluate(img => {
      const style = getComputedStyle(img);
      const width = img.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const height = img.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      return Math.abs(width - height * img.naturalWidth / img.naturalHeight) < 3;
    }), "Frame must fit the displayed photograph for " + slug);
    assert.ok(await page.locator("#story").evaluate(story => story.offsetWidth <= 620));
    const year = ENTRIES.find(entry => entry.file === slug).credit?.year;
    if (year) {
      assert.ok((await page.locator("#cap").innerText()).trim().endsWith("(" + year + ")"), slug + ": credit year must not contain grouping separators");
    }
    console.log("PASS story:", slug);
  }
  await visit("/stories/the-lights");
  const trigger = page.locator("#rx-actions button.react");
  await trigger.waitFor();
  assert.equal(await page.locator("button.starbtn").count(), 5);
  for (const star of await page.locator("button.starbtn").all()) {
    const bounds = await star.boundingBox();
    assert.ok(bounds && bounds.width >= 44 && bounds.height >= 44, "Rating touch target must be at least 44px");
  }
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await page.waitForFunction(() => document.querySelector('[role="dialog"]')?.contains(document.activeElement));
  for (const key of ["Shift+Tab", "Tab", "Tab", "Tab", "Tab", "Tab"]) {
    await page.keyboard.press(key);
    assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)), key);
  }
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  console.log("PASS sign-in dialog keyboard navigation");
  await visit("/admin");
  await page.getByRole("heading", { name: "Administrator sign in" }).waitFor();
  assert.equal(await page.locator(".moderation-panel").count(), 0);
  await visit("/write");
  await page.getByText(/Sign in with a writer or administrator account/).waitFor();
  assert.equal(await page.getByText("New story", { exact: true }).count(), 0);
  await visit("/profile");
  await page.getByText("Sign in to see your liked stories and manage your profile.").waitFor();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const profile = await page.locator("#profile").boundingBox();
    assert.ok(profile && profile.width <= 620 && profile.x >= 16, "Profile must retain readable margins");
    assert.ok(Math.abs(profile.x * 2 + profile.width - width) < 2, "Profile must stay centered");
  }
  await visit("/#entry-1");
  await page.waitForURL(base + "/stories/the-lights");
  await visit("/privacy.html");
  assert.equal(new URL(page.url()).pathname, "/privacy");
  await visit("/terms.html");
  assert.equal(new URL(page.url()).pathname, "/terms");
  const callback = await context.request.get(base + "/auth/callback", { maxRedirects: 0 });
  assert.equal(callback.status(), 307);
  assert.match(callback.headers()["cache-control"], /no-store/);
  assert.equal(new URL(callback.headers().location, base).pathname, "/");
  assert.equal(new URL(callback.headers().location, base).searchParams.get("auth_error"), "callback");
  await visit("/gallery");
  await page.locator("#lang").selectOption("es");
  await page.waitForFunction(() => document.querySelector("#lang")?.value === "es");
  await page.reload();
  await page.locator("#lang").waitFor();
  assert.equal(await page.locator("#lang").inputValue(), "es");
  await page.locator("#lang").selectOption("en");
  await page.waitForFunction(() => document.querySelector("#lang")?.value === "en");
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({ width, height: 900 });
    await visit("/gallery");
    await page.waitForFunction(() => document.querySelectorAll("#gsearch").length === 1 && document.querySelector("#gsearch").offsetWidth > 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Gallery overflow at " + width);
    const columns = width > 1000 ? 3 : width > 760 ? 2 : 1;
    const layout = await cards.evaluateAll(nodes => nodes.map(node => ({
      top: node.offsetTop, plain: ["::before", "::after"].every(side => getComputedStyle(node, side).content === "none"),
    })));
    assert.equal(layout.length, ENTRIES.length);
    assert.equal(layout.filter(card => card.top === layout[0].top).length, columns);
    assert.ok(layout.every(card => card.plain), "Cards should have no pins or lights");
    await visit("/stories/the-lights");
    await page.locator("#rx-actions button.react").waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Story overflow at " + width);
  }
  // Touch navigation follows the document scroll.
  const touch = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce",
  });
  try {
    await touch.route("**/*", route => new URL(route.request().url()).origin === base
      ? route.continue() : route.abort());
    const phone = await touch.newPage();
    await phone.goto(base + "/");
    await phone.locator("#lang").waitFor();
    await phone.locator(".blossom").tap();
    await phone.locator(".suggestion a").waitFor({timeout: 5000});
    await phone.goto(base + "/gallery");
    await phone.waitForFunction(count => !document.querySelector('div[hidden][id^="S:"]') &&
      document.querySelectorAll("#prints a.card").length === count, ENTRIES.length);
    const last = phone.locator("#prints a.card:visible").last();
    await last.waitFor({state:"visible"});
    await last.scrollIntoViewIfNeeded();
    assert.ok(await phone.evaluate(() => scrollY > 0));
    await last.tap();
    await phone.locator("#entry").waitFor();
  } finally {
    await touch.close();
  }
  // Prevent regressions against the verified zero-violation baseline.
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ["/", "/gallery", "/stories/the-lights", "/privacy", "/terms", "/profile", "/admin"]) {
    await visit(path);
    await page.locator("#lang").waitFor();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    console.log("ACCESSIBILITY BASELINE", path, JSON.stringify(results.violations.map(({ id, impact, nodes }) => ({
      id, impact, targets: nodes.map(node => node.target),
    }))));
    assert.equal(results.violations.length, 0, `Accessibility violations: ${path}`);
  }
  assert.deepEqual(errors, []);
  console.log("PASS browser smoke suite");
} finally {
  await browser.close();
}
