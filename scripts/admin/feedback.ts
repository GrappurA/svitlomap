// Lists and deletes the messages sent from the app's feedback form.
import { query } from "./d1.ts";
import {
  type Command, deleteSql, formatMessage, listSql, parseCommand, USAGE,
} from "./feedback-sql.ts";

function main(command: Command): void {
  const where = command.remote ? "REMOTE" : "local";
  if (command.action === "list") {
    const rows = query(listSql(command.limit), command.remote);
    console.log(`${rows.length} message(s), newest first (${where} database)`);
    for (const row of rows) console.log(`\n${formatMessage(row)}`);
    return;
  }
  if (query(deleteSql(command.id), command.remote).length) {
    console.log(`Deleted message #${command.id} (${where} database).`);
  } else {
    console.error(`No message #${command.id} in the ${where} database.`);
    process.exitCode = 1;
  }
}

const command = parseCommand(process.argv.slice(2));
if (command) main(command);
else {
  console.error(USAGE);
  process.exitCode = 1;
}
