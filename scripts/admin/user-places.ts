// Lists and deletes places added by users, through wrangler (its config is in apps/worker).
import { query } from "./d1.ts";
import { type Command, deleteSql, findSql, listSql, parseCommand, USAGE } from "./user-places-sql.ts";

function main(command: Command): void {
  const where = command.remote ? "REMOTE" : "local";
  if (command.action === "list") {
    const rows = query(listSql(command.limit), command.remote);
    console.log(`${rows.length} added place(s), newest first (${where} database)`);
    for (const row of rows) {
      console.log(`${row.id}  ${row.created_at}  ${row.category}  ${row.lat},${row.lon}  ${row.name}`);
    }
    return;
  }
  const [place] = query(findSql(command.id), command.remote);
  if (!place) {
    console.error(`No added place ${command.id} in the ${where} database.`);
    process.exitCode = 1;
    return;
  }
  query(deleteSql(command.id), command.remote);
  console.log(`Deleted «${place.name}» (${command.id}) and its reports (${where} database).`);
}

const command = parseCommand(process.argv.slice(2));
if (command) main(command);
else {
  console.error(USAGE);
  process.exitCode = 1;
}
