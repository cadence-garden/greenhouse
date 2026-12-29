// A lock that lives only as long as its process: a local name of the operating system that one process can hold. On Windows a
// named pipe, elsewhere a socket. However the process ends, the system gives the name back, so no lock is ever left behind.
import { createHash } from "node:crypto";
import { realpathSync, unlinkSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const IS_WINDOWS = process.platform === "win32";
const PATIENCE = 2000; // for the answer of the holder, in milliseconds
const TRIES = 5;

function nameOf(root, requestId) {
  const key = JSON.stringify([realpathSync.native(root), requestId]);
  const id = createHash("sha256").update(IS_WINDOWS ? key.toLowerCase() : key).digest("hex").slice(0, 32);
  return IS_WINDOWS ? `\\\\.\\pipe\\botanist-${id}` : join(tmpdir(), `botanist-${id}.sock`);
}

function listen(name, holder) {
  return new Promise((done, fail) => {
    const server = net.createServer((socket) => { socket.on("error", () => {}); socket.end(JSON.stringify(holder)); });
    server.once("error", (error) => (error.code === "EADDRINUSE" ? done(null) : fail(error)));
    server.listen(name, () => { server.unref(); done(server); });
  });
}

const SILENT = { isSilent: true };

// Who holds it? Null if nobody is there any more.
function askHolder(name) {
  return new Promise((done) => {
    let text = "";
    const socket = net.connect(name);
    // The time counts from the beginning, also for somebody who sends a little now and then.
    const timer = setTimeout(() => { socket.destroy(); done(SILENT); }, PATIENCE);
    socket.on("close", () => clearTimeout(timer));
    socket.on("data", (data) => { text += data; });
    socket.on("error", ({ code }) => done(["ENOENT", "ECONNREFUSED", "ECONNRESET", "EPIPE"].includes(code) ? null : SILENT));
    socket.on("end", () => { try { done(JSON.parse(text)); } catch { done(SILENT); } });
  });
}

// Gives {release}, or {holder} if another process has it.
export async function lock(root, requestId, since) {
  const name = nameOf(root, requestId);
  for (let number = 0; number < TRIES; number += 1) {
    const server = await listen(name, { since, pid: process.pid });
    if (server) return { release: () => new Promise((done) => { server.close(done); }) };
    const holder = await askHolder(name);
    if (holder) return { holder };
    // Nobody answers: it has just ended, or, elsewhere than on Windows, only its name is left over.
    if (!IS_WINDOWS) try { unlinkSync(name); } catch { /* gone already */ }
    await new Promise((done) => { setTimeout(done, 20); });
  }
  return { holder: SILENT };
}
