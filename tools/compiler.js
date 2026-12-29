import assert from "node:assert/strict";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { build } from "esbuild";

const require = createRequire(import.meta.url);
const result = await build({
  entryPoints: [require.resolve("babel-preset-solid")],
  outfile: "dist/compiler/solid-preset.cjs",
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node22.15",
  external: ["@babel/core"],
  legalComments: "eof",
  minify: true,
  metafile: true,
  write: false,
});
const allowed = new Set([
  "@babel/helper-module-imports",
  "@babel/helper-plugin-utils",
  "@babel/helper-string-parser",
  "@babel/helper-validator-identifier",
  "@babel/plugin-syntax-jsx",
  "@babel/types",
  "babel-plugin-jsx-dom-expressions",
  "babel-preset-solid",
  "entities",
  "html-entities",
  "parse5",
]);
const roots = new Set();
for (const path of Object.keys(result.metafile.inputs)) {
  assert.ok(path.startsWith("node_modules/"), path);
  roots.add(path.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)(?:\/|$)/)[1]);
}
const packages = [];
const notices = [];
for (const root of [...roots].sort()) {
  const { name, version, license } = JSON.parse(
    await readFile(root + "/package.json", "utf8"),
  );
  assert.ok(allowed.has(name), "Unexpected compiler dependency: " + name);
  packages.push({ name, version });
  const files = (await readdir(root)).filter((file) =>
    /^licen[cs]e(?:[.-].*)?$/i.test(file),
  );
  assert.ok(files.length, "Missing compiler licence: " + name);
  notices.push(
    `${name}@${version} (${license})\n\n` +
      (
        await Promise.all(
          files.sort().map((file) => readFile(root + "/" + file, "utf8")),
        )
      ).join("\n"),
  );
}
const parsers = packages.filter(({ name }) => name === "parse5");
assert.ok(parsers.length, "Missing bundled parser");
assert.ok(
  parsers.every(({ version }) => version === "8.1.1"),
  "Unpatched bundled parser",
);
await mkdir("dist/compiler", { recursive: true });
await writeFile(
  "dist/compiler/solid-preset.cjs",
  result.outputFiles[0].contents,
);
await writeFile("dist/compiler/NOTICE.txt", notices.join("\n\n---\n\n"));
await writeFile(
  "dist/.compiler-meta.json",
  JSON.stringify({ ...result.metafile, packages }),
);
