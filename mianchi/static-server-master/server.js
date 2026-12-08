const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

// 默认端口 8888，可自定义（如 node server.js 9000）
const PORT = process.argv[2] || 8888;
const PUBLIC_DIR = "public"; // 静态文件存放目录

// 创建 HTTP 服务器
const server = http.createServer((req, res) => {
  // Add CORS headers0
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Max-Age", "2592000");
  res.setHeader("Access-Control-Allow-Headers", "content-type");

  // Handle preflight requests
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const { pathname } = url.parse(req.url);
  let filePath = path.join(
    __dirname,
    PUBLIC_DIR,
    pathname === "/" ? "index.html" : pathname
  );

  // 处理文件路径，防止路径穿越攻击（如 ../）
  filePath = path.normalize(filePath);
  if (!filePath.startsWith(path.join(__dirname, PUBLIC_DIR))) {
    res.statusCode = 403;
    return res.end("403 Forbidden");
  }

  // 打印日志
  // console.log("请求:", req.url);
  // console.log("文件:", filePath);
  // console.log("存在:", fs.existsSync(filePath));



  // 获取文件扩展名，设置 Content-Type
  const ext = path.extname(filePath);
  const mimeTypes = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".clt": "application/octet-stream",
    ".b3dm": "application/octet-stream",   // ← 加
    ".pnts": "application/octet-stream",   // ← 加
  };
  const contentType = mimeTypes[ext] || "application/octet-stream";

  // 读取文件并返回
  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === "ENOENT") {
        res.statusCode = 404;
        res.end("404 Not Found");
      } else {
        res.statusCode = 500;
        res.end("500 Internal Server Error");
      }
    } else {
      res.setHeader("Content-Type", contentType);
      res.end(data);
    }
  });
});

// 启动服务器
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
  console.log(`Serving files from ./${PUBLIC_DIR}/`);
});

