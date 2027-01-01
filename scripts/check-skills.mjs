// 檢查 skill 是否符合 docs/skill-authoring.md。用法：node scripts/check-skills.mjs [repo 根目錄]
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_LINES = 100;
const TOC_WITHIN = 15;
const ROOTS = [".github/skills", ".claude/skills"];
const repo = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
const errors = [];
const fail = (file, reason) => {
  errors.push(`${file}：${reason}`);
};

const readLines = (path) => {
  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  return lines;
};

// Windows 的 git 沒有啟用符號連結時，會把連結存成只含目標路徑的文字檔
const skillDir = (path) => {
  if (!existsSync(path) || statSync(path).isDirectory()) return path;
  const target = resolve(dirname(path), readFileSync(path, "utf8").trim());
  console.warn(`注意：${path} 是文字檔，不是符號連結，改為檢查 ${target}。Claude Code 可能無法載入它。`);
  return target;
};

// shortcut: 只接受單行的 name 與 description，需要多行 YAML 時改用 YAML 套件
function field(lines, key, file) {
  const raw = lines.find((l) => l.startsWith(`${key}:`))?.slice(key.length + 1).trim();
  if (!raw) return fail(file, `缺少 ${key}`);
  if (/^[|>]/.test(raw)) return fail(file, `${key} 要寫成一行`);
  const quoted = raw.match(/^(["'])(.*)\1$/);
  if (!quoted && /^["']|: | #/.test(raw)) return fail(file, `${key} 的 YAML 格式不安全，請用成對的引號包住整個值`);
  const value = (quoted ? quoted[2] : raw).trim();
  return value || fail(file, `${key} 是空的`);
}

function checkSkill(root, name) {
  const label = `${root}/${name}`;
  const main = `${label}/SKILL.md`;
  const dir = skillDir(join(repo, root, name));
  if (!existsSync(join(dir, "SKILL.md"))) return fail(main, "找不到檔案（.github 與 .claude 兩版都要有）");

  const lines = readLines(join(dir, "SKILL.md"));
  if (lines.length > MAX_LINES) fail(main, `${lines.length} 行，上限是 ${MAX_LINES} 行（含 frontmatter）`);

  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end < 0) {
    fail(main, "第一行必須是 ---，而且 frontmatter 要用 --- 結束");
  } else {
    const header = lines.slice(1, end);
    const skillName = field(header, "name", main);
    if (skillName) {
      if (skillName.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(skillName))
        fail(main, `name「${skillName}」只能用小寫英文、數字和單一連字號，最多 64 字，頭尾不能是連字號`);
      if (skillName !== name) fail(main, `name「${skillName}」和資料夾「${name}」不同名`);
    }
    const description = field(header, "description", main);
    if (description && [...description].length > 1024)
      fail(main, `description 有 ${[...description].length} 字，上限是 1024 字`);
  }

  for (const file of readdirSync(dir, { recursive: true })) {
    if (!file.endsWith(".md") || file === "SKILL.md") continue;
    const ref = readLines(join(dir, file));
    const hasToc = ref.slice(0, TOC_WITHIN).some((l) => /^#+\s*(目錄|(table of )?contents)\s*$/i.test(l));
    if (ref.length > MAX_LINES && !hasToc)
      fail(`${label}/${file.replaceAll("\\", "/")}`, `${ref.length} 行，超過 ${MAX_LINES} 行要在前 ${TOC_WITHIN} 行內有「## 目錄」`);
  }
}

const names = new Set(
  ROOTS.filter((r) => existsSync(join(repo, r)))
    .flatMap((r) => readdirSync(join(repo, r)))
    .filter((n) => !n.startsWith(".")),
);
if (names.size === 0) fail(repo, "找不到任何 skill");
for (const name of names) for (const root of ROOTS) checkSkill(root, name);

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n未通過：${errors.length} 項`);
  process.exitCode = 1;
} else {
  console.log(`通過：${[...names].join("、")}（.github 與 .claude）`);
}
