// Prints the Вінниця comparison summary (docs/vinnytsia-compare-plan.md).
// npm run vinnytsia-report [-- --remote]
import { query } from "./d1.ts";
import { formatReport, REPORT_SQL, type ReportRow } from "./vinnytsia-report-text.ts";

const remote = process.argv.includes("--remote");
const rows = query(REPORT_SQL, remote) as unknown as ReportRow[];
console.log(`Вінниця hours comparison (${remote ? "REMOTE" : "local"} database)`);
console.log(formatReport(rows, new Date()));
