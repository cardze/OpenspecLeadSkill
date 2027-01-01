// 檢查 skill 是否符合 docs/skill-authoring.md。用法：node scripts/check-skills.mjs [repo 根目錄]
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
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

// 取出 Markdown 連結的相對路徑（以 skill 資料夾為起點），略過程式碼範例、網址和頁內錨點
function links(lines, file) {
  const text = lines.join("\n").replace(/^(```+|~~~+)[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, "");
  return [...text.matchAll(/\]\(\s*<?([^)\s>]+)|^\[[^\]]+\]:\s*<?([^\s>]+)/gm)]
    .map((m) => (m[1] ?? m[2]).split("#")[0])
    .filter((target) => target && !/^[a-z][a-z0-9+.-]*:/i.test(target))
    .map((target) => posix.join(posix.dirname(file), target));
}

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

  const entries = readdirSync(dir, { recursive: true })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => !f.split("/").some((part) => part.startsWith("."))); // 例如 .DS_Store
  const linkedFrom = new Map(entries.map((f) => [f, []]));
  for (const file of entries.filter((f) => f.endsWith(".md"))) {
    for (const target of links(readLines(join(dir, file)), file)) {
      // 用清單比對才分得出大小寫，macOS 和 Windows 的檔案系統分不出來
      if (linkedFrom.has(target)) linkedFrom.get(target).push(file);
      else if (!target.startsWith("../") || !existsSync(join(dir, target)))
        fail(`${label}/${file}`, `連結指向不存在的檔案 ${target}`);
    }
  }
  for (const [file, from] of linkedFrom) {
    if (file === "SKILL.md" || from.includes("SKILL.md") || statSync(join(dir, file)).isDirectory()) continue;
    const others = from.filter((f) => f !== file);
    fail(
      `${label}/${file}`,
      others.length ? `SKILL.md 沒有直接連結，只有 ${others.join("、")} 連到它` : "孤兒檔，沒有任何檔案連到它",
    );
  }

  for (const file of entries) {
    if (!file.endsWith(".md") || file === "SKILL.md") continue;
    const ref = readLines(join(dir, file));
    const hasToc = ref.slice(0, TOC_WITHIN).some((l) => /^#+\s*(目錄|(table of )?contents)\s*$/i.test(l));
    if (ref.length > MAX_LINES && !hasToc)
      fail(`${label}/${file}`, `${ref.length} 行，超過 ${MAX_LINES} 行要在前 ${TOC_WITHIN} 行內有「## 目錄」`);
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
