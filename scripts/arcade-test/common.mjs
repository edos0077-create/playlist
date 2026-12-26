// 검사들이 함께 쓰는 것. Playwright 는 저장소 밖이나 안 어디에 깔려 있어도 되고, 화면 그림은 임시 폴더에 저장한다
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import { fileURLToPath } from "url";
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), O = "http://127.0.0.1:8772", OUT = path.join(os.tmpdir(), "bunny-arcade") + path.sep; fs.mkdirSync(OUT, { recursive: true });
let pw; for (const at of [ROOT + "/", process.cwd() + "/", "/opt/node22/lib/node_modules/"]) try { pw = createRequire(at)("playwright"); break; } catch (_) {}
if (!pw) { console.log("Playwright 가 없어요:  npm i --no-save playwright && npx playwright install chromium"); process.exit(1); }
export const chromium = pw.chromium; console.log("화면 그림:", OUT);
