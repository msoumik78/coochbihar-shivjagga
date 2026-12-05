import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { root } from "./db.js";

const prefix = path.join(root, "run");
const publicDir = path.join(root, "public");
const mediaDir = path.join(root, "data", "uploads");
fs.mkdirSync(path.join(prefix, "logs"), { recursive: true });
fs.mkdirSync(path.join(prefix, "temp"), { recursive: true });
fs.mkdirSync(mediaDir, { recursive: true });

const mime = ["/opt/homebrew/etc/nginx/mime.types", "/usr/local/etc/nginx/mime.types"].find((file) => fs.existsSync(file));
if (!mime) {
  console.error("Could not find nginx mime.types.");
  process.exit(1);
}

const conf = path.join(prefix, "nginx.conf");
fs.writeFileSync(
  conf,
  `worker_processes 1;
error_log logs/error.log;
pid logs/nginx.pid;
events { worker_connections 128; }
http {
  include ${mime};
  default_type application/octet-stream;
  access_log logs/access.log;
  sendfile on;
  etag off;
  if_modified_since off;
  expires off;
  client_max_body_size 12m;
  client_body_temp_path temp/client;
  proxy_temp_path temp/proxy;
  server {
    listen 127.0.0.1:8080;
    server_name localhost;
    root ${publicDir};
    index index.html;
    add_header Cache-Control "no-store, no-cache, must-revalidate, max-age=0" always;
    add_header Pragma "no-cache" always;
    add_header Expires "0" always;
    location /api/ {
      proxy_pass http://127.0.0.1:3000;
      proxy_set_header Host $host;
    }
    location /media/ {
      alias ${mediaDir}/;
    }
    location / {
      try_files $uri $uri.html $uri/ =404;
    }
  }
}
`
);

const children = [
  spawn(process.execPath, [path.join(root, "server", "index.js")], { stdio: "inherit" }),
  spawn("nginx", ["-p", prefix, "-c", "nginx.conf", "-g", "daemon off;"], { stdio: "inherit" }),
];

function stop() {
  for (const child of children) child.kill("SIGTERM");
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
children.forEach((child) => child.on("exit", stop));

console.log("Open http://127.0.0.1:8080");
