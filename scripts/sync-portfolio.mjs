import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const readmePath = path.join(root, "README.md");
const projectsPath = path.join(root, "data", "projects.json");
const readme = await readFile(readmePath, "utf8");
const projects = JSON.parse(await readFile(projectsPath, "utf8"));
const startMarker = "<!-- projects:start -->";
const endMarker = "<!-- projects:end -->";
const startIndex = readme.indexOf(startMarker);
const endIndex = readme.indexOf(endMarker);

if (startIndex < 0 || endIndex < 0 || endIndex <= startIndex) {
  throw new Error("README.md must contain one ordered projects marker pair.");
}

if (
  readme.indexOf(startMarker, startIndex + startMarker.length) !== -1 ||
  readme.indexOf(endMarker, endIndex + endMarker.length) !== -1
) {
  throw new Error("README.md must contain exactly one projects marker pair.");
}

const section = projects
  .map(({ slug, name, description, demoUrl, repositoryUrl }) => {
    if (![slug, name, description, demoUrl, repositoryUrl].every(Boolean)) {
      throw new Error(`Project entry is missing a required field: ${slug || name || "unknown"}`);
    }

    return [
      `### ${name}`,
      "",
      description,
      "",
      `- [Open the ${name} live project](${demoUrl})`,
      `- [View the ${name} GitHub repository](${repositoryUrl})`,
      `- [Watch the ${name} automated visual tour](previews/${slug}.webm)`,
      "",
      `![Screenshot preview of ${name}](previews/${slug}.png)`
    ].join("\n");
  })
  .join("\n\n");

const contentStart = startIndex + startMarker.length;
const contentEnd = endIndex;
const updatedReadme = `${readme.slice(0, contentStart)}\n\n${section}\n\n${readme.slice(contentEnd)}`;

await writeFile(readmePath, updatedReadme);
