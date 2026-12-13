import { useState } from "react";
import { addLine, removeLine, type SavedLine } from "./line-model.ts";
import { readLines, writeLines } from "./line-storage.ts";

export function useLines() {
  const [lines, setLines] = useState(readLines);
  const [failed, setFailed] = useState(false);

  const save = (next: SavedLine[]) => {
    setLines(next);
    setFailed(!writeLines(next));
  };

  return {
    lines,
    failed,
    add(line: Omit<SavedLine, "id">) {
      // Not crypto.randomUUID: it is missing over plain HTTP.
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      save(addLine(lines, line, id));
    },
    remove(id: string) {
      save(removeLine(lines, id));
    },
  };
}
