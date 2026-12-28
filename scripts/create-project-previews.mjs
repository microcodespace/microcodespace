import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const projectsPath = path.join(root, "src", "data", "projects.json");
const outputDirectory = path.join(root, "public", "previews");
const projects = JSON.parse(await readFile(projectsPath, "utf8"));
const recordingDirectory = await mkdtemp(path.join(tmpdir(), "microcodespace-previews-"));
const browser = await chromium.launch({ headless: true });
const allowedHosts = new Set([
  "flipper-zero-virtual.vercel.app",
  "werk-repo.vercel.app",
  "maria-ashen-seven.vercel.app"
]);

try {
  await mkdir(outputDirectory, { recursive: true });

  for (const project of projects) {
    const targetUrl = new URL(project.demoUrl);
    if (
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) ||
      targetUrl.protocol !== "https:" ||
      !allowedHosts.has(targetUrl.hostname) ||
      !Array.isArray(project.tourSteps) ||
      project.tourSteps.length === 0 ||
      !project.tourSummary
    ) {
      throw new Error(`Invalid preview configuration for ${project.name || "unknown project"}.`);
    }

    const expectedHost = targetUrl.hostname;
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: {
        dir: recordingDirectory,
        size: { width: 1280, height: 720 }
      }
    });
    const page = await context.newPage();
    const video = page.video();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(project.demoUrl, {
      waitUntil: "domcontentloaded",
      timeout: 60000
    });
    await page.waitForLoadState("load", { timeout: 60000 });
    await page.waitForTimeout(1500);

    const actualHost = new URL(page.url()).hostname;
    if (actualHost !== expectedHost) {
      throw new Error(`${project.name} redirected to an unexpected host: ${actualHost}`);
    }

    const title = await page.title();
    if (!title.trim()) {
      throw new Error(`${project.name} did not expose a page title.`);
    }

    await page.screenshot({
      path: path.join(outputDirectory, `${project.slug}.png`),
      animations: "disabled"
    });

    const maxScroll = await page.evaluate(
      () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    );
    const scrollSteps = Math.min(7, Math.ceil(maxScroll / 720));

    for (let step = 1; step <= scrollSteps; step += 1) {
      const top = Math.round((maxScroll * step) / scrollSteps);
      await page.evaluate((scrollTop) => window.scrollTo(0, scrollTop), top);
      await page.waitForTimeout(700);
    }

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    await context.close();
    await video.saveAs(path.join(outputDirectory, `${project.slug}.webm`));

    const guide = [
      `# ${project.name} visual-tour text guide`,
      "",
      project.tourSummary,
      "",
      "## Tour steps",
      "",
      ...project.tourSteps.map((step) => `- ${step}`),
      "",
      `Visit the [${project.name} live project](${project.demoUrl}).`
    ].join("\n");

    await writeFile(
      path.join(outputDirectory, `${project.slug}-guide.md`),
      `${guide}\n`
    );

    console.log(`Created ${project.slug} preview for "${title}".`);
  }
} finally {
  await browser.close();
  await rm(recordingDirectory, { recursive: true, force: true });
}
