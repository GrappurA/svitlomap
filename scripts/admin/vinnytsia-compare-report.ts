// Prints the Вінниця comparison summary (docs/vinnytsia-compare-plan.md).
// npm run vinnytsia-report -- --pc       this PC's runs (data/vinnytsia/compare.sqlite)
// npm run vinnytsia-report [-- --remote] the Worker's table, local or live
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { query } from "./d1.ts";
import { formatReport, REPORT_SQL, type ReportRow } from "./vinnytsia-report-text.ts";

const PC_FILE = fileURLToPath(new URL("../../data/vinnytsia/compare.sqlite", import.meta.url));

function pcRows(): ReportRow[] {
  if (!existsSync(PC_FILE)) throw new Error(`no runs yet: ${PC_FILE} does not exist`);
  const sqlite = new DatabaseSync(PC_FILE);
  try {
    return sqlite.prepare(REPORT_SQL).all() as unknown as ReportRow[];
  } finally {
    sqlite.close();
  }
}

const args = process.argv.slice(2);
const where = args.includes("--pc") ? "this PC" : args.includes("--remote") ? "REMOTE database" : "local database";
const rows = args.includes("--pc") ? pcRows() : query(REPORT_SQL, args.includes("--remote")) as unknown as ReportRow[];
console.log(`Вінниця hours comparison (${where})`);
console.log(formatReport(rows, new Date()));
