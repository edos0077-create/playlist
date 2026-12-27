// 검사들이 함께 쓰는 것. Playwright 는 저장소 밖이나 안 어디에 깔려 있어도 되고, 화면 그림은 임시 폴더에 저장한다
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import { fileURLToPath } from "url";
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), O = "http://127.0.0.1:8772", OUT = path.join(os.tmpdir(), "bunny-arcade") + path.sep; fs.mkdirSync(OUT, { recursive: true });
let pw; for (const at of [ROOT + "/", process.cwd() + "/", "/opt/node22/lib/node_modules/"]) try { pw = createRequire(at)("playwright"); break; } catch (_) {}
if (!pw) { console.log("Playwright 가 없어요:  npm i --no-save playwright && npx playwright install chromium"); process.exit(1); }
// 난이도는 앞 단계에서 A 를 받아야 열린다. 검사에서는 모든 단계를 열어 둔 채 시작한다 (해금 검사 unlock.mjs 는 plain 으로 잠긴 채)
const ALL = Object.fromEntries(fs.readdirSync(ROOT + "/rhythm").filter((f) => /^[0-9a-f]{1,8}\.json$/.test(f)).flatMap((f) => ["tap", "drum", "run", "dance", "copy"].flatMap((g) => [0, 1, 2].map((d) => [`${g}:${f.slice(0, -5)}:${d}`, 86e4]))));
export const plain = pw.chromium, chromium = { launch: async (o) => { const b = await pw.chromium.launch(o), make = b.newContext.bind(b); b.newContext = async (q) => { const c = await make(q); await c.addInitScript((a) => { if (!localStorage.getItem("arc-best")) localStorage.setItem("arc-best", a); if (!localStorage.getItem("rb2-best")) localStorage.setItem("rb2-best", JSON.stringify({ "0:0": [0, 87e5, 1], "0:1": [0, 87e5, 1], "0:2": [0, 87e5, 1] })); }, JSON.stringify(ALL)); return c; }; return b; } }; console.log("화면 그림:", OUT);
