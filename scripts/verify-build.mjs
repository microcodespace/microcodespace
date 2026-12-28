import { access, readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

const output = resolve("dist");
const requiredFiles = [
  "index.html",
  "favicon.svg",
  "og-image.png",
  "assets/brand/microcode-mark.svg",
  "assets/social/social-card.svg",
  "sitemap.xml",
  "robots.txt"
];

for (const file of requiredFiles) {
  await access(resolve(output, file));
}

const html = await readFile(resolve(output, "index.html"), "utf8");
const projects = JSON.parse(await readFile(resolve("src/data/projects.json"), "utf8"));
const requiredContent = [
  "Understanding systems.",
  "Projects",
  "Technologies",
  "Interests",
  "CONTACT",
  "aria-controls=\"primary-navigation\""
];

for (const text of requiredContent) {
  if (!html.includes(text)) {
    throw new Error(`Built site is missing expected content: ${text}`);
  }
}

for (const project of projects) {
  for (const asset of [project.previewImage, project.previewVideo, `previews/${project.slug}-guide.md`]) {
    await access(resolve(output, asset));
  }

  for (const text of [
    project.name,
    project.description,
    project.demoUrl,
    project.repositoryUrl,
    project.previewImage,
    project.previewVideo,
    `Read the ${project.name} tour text guide`
  ]) {
    if (!html.includes(text)) {
      throw new Error(`Built site is missing ${project.name} project content: ${text}`);
    }
  }
}

if (!html.includes("/microcodespace/")) {
  throw new Error("Built site does not include the expected GitHub Pages base path.");
}

const cssFiles = (await readdir(resolve(output, "_astro"))).filter((file) => file.endsWith(".css"));
const styles = await Promise.all(cssFiles.map((file) => readFile(resolve(output, "_astro", file), "utf8")));
if (!styles.some((style) => style.includes("prefers-reduced-motion"))) {
  throw new Error("Built CSS does not include reduced-motion support.");
}

console.log(`Verified ${requiredFiles.length} required build files and ${requiredContent.length} content markers.`);
