import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const url = process.env.URL || "http://127.0.0.1:8741/";
try {
  for (const width of [390, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: 844 },
      hasTouch: width < 500,
    });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    p.on("request", (r) => {
      if (r.method() !== "GET" || !r.url().startsWith(url))
        errors.push(r.url());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const check = async (selector) => {
      await p.waitForSelector(selector);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        p.url(),
      );
    };
    await p.addInitScript(() => {
      const original = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (dest, ...args) {
        if (dest instanceof AudioDestinationNode) {
          window.meter = this.context.createAnalyser();
          original.call(this, window.meter);
        }
        return original.call(this, dest, ...args);
      };
    });
    const signal = async () => {
      await p.waitForTimeout(220);
      return p.evaluate(() => {
        const a = new Float32Array(window.meter.fftSize);
        window.meter.getFloatTimeDomainData(a);
        return Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
      });
    };
    await p.goto(url);
    await check(".hero");
    const png = await p.screenshot({ path: "/tmp/earmatch-" + width + ".png" });
    await p.click(".hero .btn");
    await check("#file");
    await p.setInputFiles("#file", "data/3.wav");
    await p.waitForSelector('#now:text("3.wav")');
    await p.click("#reset");
    for (let i = 0; i < 10; i++) {
      await p.locator(".listen").first().click();
      await p.locator(".listen").last().click();
      await p
        .locator(".pick")
        .nth(i % 3)
        .click();
    }
    await p.click('main a[href="#match"]');
    await check("article");
    assert.equal(await p.locator("article").count(), 16);
    await p.fill("#budget", "25");
    assert.equal(
      await p.locator("article h3").first().textContent(),
      "Moondrop Chu",
    );
    await p.click("[data-tune]");
    await check("pre");
    const pending = p.waitForEvent("download");
    await p.click("[download]");
    assert.ok((await pending).suggestedFilename().endsWith(".txt"));
    await p.click('nav a[href="#scan"]');
    await check("#scans");
    for (const c of await p.locator("#scans section").all()) {
      await c.locator("[type=file]").first().setInputFiles({
        buffer: png,
        mimeType: "image/png",
        name: "fixture.png",
      });
      await c.locator("[type=number]").fill("25");
      const cv = c.locator("canvas");
      await cv.waitFor();
      const { width: w } = await cv.boundingBox();
      for (const [x, y] of [
        [0.1, 0.1],
        [0.35, 0.1],
        [0.4, 0.2],
        [0.6, 0.2],
        [0.5, 0.1],
        [0.5, 0.3],
        [0.49, 0.19],
      ])
        await cv.click({ position: { x: x * w, y: y * w } });
      assert.match(await c.locator("output").textContent(), /Approx/);
    }
    await p.click('nav a[href="#space"]');
    await check("[data-s]");
    assert.equal(await p.locator(".subject").count(), 3);
    for (const b of await p.locator("[data-s]").all()) {
      await b.click();
      const rms = await signal();
      console.log("Spatial RMS", rms);
      assert.ok(rms > 0.0002 && rms < 0.1);
    }
    assert.equal(await p.locator("output").textContent(), "");
    await p.click("#stop");
    await p.click('nav a[href="#scan"]');
    await p.getByText("Delete photo").first().click();
    assert.equal(await p.locator("canvas:visible").count(), 1);
    await p.click('nav a[href="#library"]');
    await check(".reviews");
    await p.click("footer a");
    await check("#clear");
    assert.deepEqual(errors, []);
    console.log("PASS", width);
    await p.close();
  }
} finally {
  await browser.close();
}
