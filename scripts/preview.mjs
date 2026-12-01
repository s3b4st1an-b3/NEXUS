import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { pipeline } from "node:stream";

const root = resolve("out");
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp4": "video/mp4",
  ".txt": "text/plain; charset=utf-8",
};
await stat(resolve(root, "index.html"));

createServer(async (request, response) => {
  let file;
  let size;
  try {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    file = resolve(root, "." + decodeURIComponent(pathname));
    if (file !== root && !file.startsWith(root + sep)) throw Error();
    if ((await stat(file)).isDirectory()) file = resolve(file, "index.html");
    size = (await stat(file)).size;
  } catch {
    response.writeHead(404, { "Content-Type": types[".html"] });
    pipeline(createReadStream(resolve(root, "404.html")), response, () => {});
    return;
  }
  const headers = {
    "Content-Type": types[extname(file)] ?? "application/octet-stream",
    "Accept-Ranges": "bytes",
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
  const start = range
    ? range[1]
      ? Number(range[1])
      : Math.max(0, size - Number(range[2]))
    : 0;
  const end =
    range?.[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  if (range && (start > end || start >= size)) {
    response
      .writeHead(416, { ...headers, "Content-Range": `bytes */${size}` })
      .end();
    return;
  }
  response.writeHead(range ? 206 : 200, {
    ...headers,
    "Content-Length": Math.max(0, end - start + 1),
    ...(range ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
  });
  if (request.method === "HEAD" || !size) response.end();
  else pipeline(createReadStream(file, { start, end }), response, () => {});
}).listen(port, "127.0.0.1", () =>
  console.log(`NEXUS en http://127.0.0.1:${port}`),
);
