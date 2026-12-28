import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://microcodespace.github.io",
  base: "/microcodespace",
  output: "static",
  build: {
    format: "directory"
  }
});
