// What the tests use beyond the Worker types, so that no Node type package is needed.
declare module "*?raw" {
  const text: string;
  export default text;
}

declare module "node:sqlite" {
  export type SQLInputValue = string | number | null;
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): {
      all(...values: SQLInputValue[]): Record<string, unknown>[];
      get(...values: SQLInputValue[]): Record<string, unknown> | undefined;
      run(...values: SQLInputValue[]): unknown;
    };
  }
}

declare module "node:fs" {
  export function readFileSync(path: URL | string, encoding: "utf8"): string;
}
