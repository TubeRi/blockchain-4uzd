import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";

export async function serve() {
  const files = [
    ["/", "index.html", "text/html"],
    ["/style.css", "style.css", "text/css"],
    ["/app.js", "app.js", "text/javascript"]
  ];
  const assets = new Map(await Promise.all(files.map(async ([path, filename, type]) => [
    path, { type, body: await readFile(new URL("../web/" + filename, import.meta.url)) }
  ])));

  const server = createServer((request, response) => {
    const asset = assets.get(request.url.split("?")[0]);
    const found = asset && (request.method === "GET" || request.method === "HEAD");
    const { type, body } = found ? asset : { type: "text/plain", body: Buffer.from("Not found") };
    response.writeHead(found ? 200 : 404, {
      "Content-Type": type + "; charset=utf-8",
      "Content-Length": body.length,
      "Cache-Control": "no-store"
    });
    response.end(request.method === "HEAD" ? undefined : body);
  });
  server.listen(8080, "127.0.0.1");
  await once(server, "listening");
  console.log("DApp: http://127.0.0.1:8080");
}
