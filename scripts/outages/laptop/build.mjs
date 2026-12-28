// Main PC: node scripts/outages/laptop/build.mjs
// Makes dist/spare-laptop/usb (goes to the laptop by USB) and dist/spare-laptop/svitlo-fetcher (goes over SSH). The .env is not copied.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = join(here, "../../../dist/spare-laptop");
const usb = join(out, "usb");
const fetcher = join(out, "svitlo-fetcher");
mkdirSync(usb, { recursive: true });
mkdirSync(fetcher, { recursive: true });

// cmd.exe needs CRLF, whatever git did to the line endings.
const copy = (name, to) => writeFileSync(join(to, name), readFileSync(join(here, name), "utf8").replace(/\r?\n/g, "\r\n"));
copy("enable-ssh.cmd", usb);
copy("enable-ssh.ps1", usb);
copyFileSync(join(homedir(), ".ssh/svitlo_laptop.pub"), join(usb, "laptop.pub"));
copy("run.cmd", fetcher);
copy("install.ps1", fetcher);
await build({
  entryPoints: [join(here, "../fetch.ts")], outfile: join(fetcher, "fetch.mjs"),
  bundle: true, platform: "node", format: "esm", target: "node22",
});
console.log(out);
