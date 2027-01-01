// 執行：node --test scripts/check-skills.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./check-skills.mjs", import.meta.url));
const text = (n, first = []) => [...first, ...Array(n - first.length).fill("x")].join("\n") + "\n";
const head = (name = "demo", description = "做某件事。需要時使用。") =>
  ["---", `name: ${name}`, `description: ${description}`, "---", "[a](./references/a.md)"];
const plain = head().slice(0, -1);

function run({ skill = text(100, head()), ref = text(100), claude = skill, extra = {} } = {}) {
  const repo = mkdtempSync(join(tmpdir(), "check-skills-"));
  try {
    for (const [root, body] of [[".github", skill], [".claude", claude]]) {
      if (body === null) continue;
      const dir = join(repo, root, "skills", "demo");
      mkdirSync(join(dir, "references"), { recursive: true });
      writeFileSync(join(dir, "SKILL.md"), body);
      writeFileSync(join(dir, "references", "a.md"), ref);
      for (const [file, content] of Object.entries(extra)) writeFileSync(join(dir, file), content);
    }
    const { status, stderr } = spawnSync(process.execPath, [script, repo], { encoding: "utf8" });
    return { status, stderr };
  } finally {
    rmSync(repo, { recursive: true });
  }
}

const passes = {
  "剛好 100 行": {},
  "CRLF 換行": { skill: text(100, head()).replaceAll("\n", "\r\n") },
  "長參照檔有目錄": { ref: text(101, ["# A", "", "## 目錄"]) },
  "description 剛好 1024 字": { skill: text(9, head("demo", "字".repeat(1024))) },
  "略過程式碼、網址、錨點和隱藏檔": {
    skill: text(20, [...head(), "`[x](./no.md)`", "```", "[x](./no.md)", "```", "[x](https://example.com/a.md)", "[x](#a)", "[x](./references/a.md#b)"]),
    extra: { ".DS_Store": "x" },
  },
};
for (const [name, input] of Object.entries(passes))
  test(`通過：${name}`, () => assert.deepEqual(run(input), { status: 0, stderr: "" }));

const blocks = {
  "SKILL.md 101 行": [{ skill: text(101, head()) }, /SKILL\.md：101 行/],
  "只有 .claude 版違規": [{ claude: text(101, head()) }, /^\.claude\/skills\/demo\/SKILL\.md：101 行/],
  "缺少 .claude 版": [{ claude: null }, /\.claude\/skills\/demo\/SKILL\.md：找不到檔案/],
  "長參照檔沒有目錄": [{ ref: text(101) }, /references\/a\.md：101 行/],
  "目錄放太後面": [{ ref: text(101, [...Array(15).fill("x"), "## 目錄"]) }, /前 15 行/],
  "name 有大寫": [{ skill: text(9, head("Demo")) }, /只能用小寫/],
  "name 連續連字號": [{ skill: text(9, head("de--mo")) }, /單一連字號/],
  "name 和資料夾不同": [{ skill: text(9, head("other")) }, /不同名/],
  "description 太長": [{ skill: text(9, head("demo", "字".repeat(1025))) }, /1025 字/],
  "description 是空的": [{ skill: text(9, head("demo", "")) }, /缺少 description/],
  "description 會弄壞 YAML": [{ skill: text(9, head("demo", "Use: this")) }, /YAML/],
  "孤兒檔": [{ extra: { "references/b.md": "x\n" } }, /references\/b\.md：孤兒檔/],
  "沒有連到任何參照檔": [{ skill: text(9, plain) }, /references\/a\.md：孤兒檔/],
  "孤兒檔不是 .md": [{ extra: { "references/b.txt": "x\n" } }, /references\/b\.txt：孤兒檔/],
  "只被其他參照檔連到": [
    { ref: "[b](./b.md)\n", extra: { "references/b.md": "x\n" } },
    /references\/b\.md：SKILL\.md 沒有直接連結，只有 references\/a\.md 連到它/,
  ],
  "連結指向不存在的檔案": [{ skill: text(9, [...head(), "[x](./references/no.md)"]) }, /SKILL\.md：連結指向不存在的檔案 references\/no\.md/],
  "連結大小寫不符": [{ skill: text(9, [...head(), "[x](./references/A.md)"]) }, /不存在的檔案 references\/A\.md/],
  "沒有 frontmatter": [{ skill: text(9) }, /第一行必須是 ---/],
};
for (const [name, [input, reason]] of Object.entries(blocks))
  test(`擋下：${name}`, () => {
    const { status, stderr } = run(input);
    assert.equal(status, 1);
    assert.match(stderr, reason);
  });
