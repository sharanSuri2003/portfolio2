#!/usr/bin/env node
import crypto from "node:crypto";
import process from "node:process";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEYLEN = 64;
const MAXMEM = 64 * 1024 * 1024;

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAXMEM,
  });
  return `scrypt:${SCRYPT_N}:${SCRYPT_R}:${SCRYPT_P}:${salt}:${derived.toString("hex")}`;
}

function readHiddenPrompt(label) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stderr = process.stderr;
    stderr.write(label);

    if (!stdin.isTTY) {
      let data = "";
      stdin.setEncoding("utf8");
      stdin.on("data", (chunk) => {
        data += chunk;
      });
      stdin.on("end", () => resolve(data.replace(/\r?\n$/, "")));
      stdin.on("error", reject);
      return;
    }

    let buffer = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
    };

    const onData = (ch) => {
      if (ch === "\u0003") {
        cleanup();
        stderr.write("\n");
        process.exit(130);
      }
      if (ch === "\r" || ch === "\n") {
        cleanup();
        stderr.write("\n");
        resolve(buffer);
        return;
      }
      if (ch === "\u007f" || ch === "\b") {
        if (buffer.length > 0) {
          buffer = buffer.slice(0, -1);
        }
        return;
      }
      buffer += ch;
    };

    stdin.on("data", onData);
  });
}

function parseArgs(argv) {
  const opts = { password: null, raw: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--raw") {
      opts.raw = true;
    } else if (arg === "--password" || arg === "-p") {
      const next = argv[i + 1];
      if (next === undefined) {
        throw new Error("Missing value after --password");
      }
      opts.password = next;
      i += 1;
    } else if (!arg.startsWith("-") && opts.password === null) {
      opts.password = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`Usage:
  npm run hash-password
  npm run hash-password -- --password "your-strong-password"
  npm run hash-password -- --password "your-strong-password" --raw

Generates an scrypt ADMIN_PASSWORD_HASH (colon-delimited, Docker Compose .env safe)
and a fresh 32-byte SESSION_SECRET for the private /admin dashboard.`);
    process.exit(0);
  }

  let password = opts.password;
  if (password === null) {
    password = await readHiddenPrompt("Enter admin password: ");
    if (process.stdin.isTTY) {
      const confirm = await readHiddenPrompt("Confirm admin password: ");
      if (password !== confirm) {
        console.error("Passwords do not match.");
        process.exit(1);
      }
    }
  }

  if (!password || password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  const hash = hashPassword(password);
  if (opts.raw) {
    console.log(hash);
    return;
  }

  const sessionSecret = crypto.randomBytes(32).toString("hex");
  console.log("\nAdd these values to your .env file (keep .env private and untracked):\n");
  console.log(`ADMIN_PASSWORD_HASH=${hash}`);
  console.log(`SESSION_SECRET=${sessionSecret}\n`);
}

main().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
