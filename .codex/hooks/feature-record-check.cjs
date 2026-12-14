const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "../..");
const registry = path.join(root, ".codex", "feature-records.json");
const featureId = /\b(?:GAME|GAL|ADM|HOME|LEGAL|OPS|SEC|LEC|AUTH)-[\w·-]+\b/;
const notionLink = /^https:\/\/(?:www\.notion\.so|app\.notion\.com)\//;
const evidenceRoot = path.join(root, "generated", "worklog");

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

function hasCapture(value) {
  if (typeof value !== "string") return false;
  const file = path.resolve(root, value);
  const relative = path.relative(evidenceRoot, file);
  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative)
    && /\.(?:png|jpe?g|webp)$/i.test(file) && fs.existsSync(file) && fs.statSync(file).size > 0;
}

function review() {
  const entries = JSON.parse(fs.readFileSync(registry, "utf8"));
  const issues = [];
  const diff = git(["diff", "HEAD", "--", "docs/development-checklist.md"]);
  const checked = new Set(diff.split("\n").filter((line) => /^\+\s*- \[x\]/i.test(line))
    .map((line) => line.match(featureId)?.[0]).filter(Boolean));
  for (const id of checked) {
    if (!entries[id]) issues.push(`${id}: .codex/feature-records.json에 기능 기록이 없습니다.`);
  }
  for (const [id, entry] of Object.entries(entries)) {
    if (entry.state === "pending" && !checked.has(id)) {
      if (entry.blockedReason) continue;
      issues.push(`${id}: 작업 기록을 마치거나, 실패한 단계와 사유를 blockedReason에 남기세요.`);
      continue;
    }
    if (!notionLink.test(entry.notion ?? "")) issues.push(`${id}: 기능별 노션 페이지 링크 누락.`);
    if (!Array.isArray(entry.captures) || !entry.captures.length || !entry.captures.every(hasCapture)) {
      issues.push(`${id}: generated/worklog 아래 실제 캡처 파일 누락.`);
    }
    if (!Array.isArray(entry.notionImages) || entry.notionImages.length !== entry.captures?.length
        || !entry.notionImages.every((src) => /^notion-file-block:\/\//.test(src))) {
      issues.push(`${id}: 캡처 업로드 후 노션 되읽기에서 확인한 이미지 참조 누락.`);
    }
  }
  return issues;
}

const event = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
let issues;
try {
  issues = review();
} catch (error) {
  issues = [`기록 확인 중 오류: ${error.message}`];
}
if (issues.length && !event.stop_hook_active) {
  console.log(JSON.stringify({ decision: "block", reason: `기능별 노션 기록을 확인하세요.\n${issues.join("\n")}\n기록이 막혔다면 완료 표시를 보류하고 미확인 항목을 최종 답변에 적으세요.` }));
} else {
  console.log("{}");
}
