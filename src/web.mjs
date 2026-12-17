import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";

const files = new Map([
  ["/", ["index.html", "text/html"]],
  ["/style.css", ["style.css", "text/css"]],
  ["/app.js", ["app.js", "text/javascript"]],
  ["/contract.json", ["contract.json", "application/json"]]
]);

export async function serve() {
  const server = createServer(async (request, response) => {
    const file = files.get(request.url.split("?")[0]);
    response.setHeader("Cache-Control", "no-store");
    if (!file || !["GET", "HEAD"].includes(request.method)) {
      response.writeHead(404).end("Not found");
      return;
    }

    // Read on request so a fresh deployment is available without restarting the server.
    const [filename, type] = file;
    try {
      const body = await readFile(new URL("../web/" + filename, import.meta.url));
      response.writeHead(200, {
        "Content-Type": type + "; charset=utf-8",
        "Content-Length": body.length
      });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch (error) {
      if (error.code === "ENOENT") response.writeHead(404).end("Not found");
      else response.writeHead(500).end("Could not read file");
    }
  });
  server.listen(8080, "127.0.0.1");
  await once(server, "listening");
  console.log("DApp: http://127.0.0.1:8080");
}
