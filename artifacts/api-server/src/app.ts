import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import router from "./routes";

const app: Express = express();

app.use(cors());

app.use((req: Request, _res: Response, next: NextFunction) => {
  const ct = req.headers["content-type"] ?? "";
  if (req.method !== "GET" && req.method !== "HEAD" && !ct.includes("json") && !ct.includes("urlencoded")) {
    req.headers["content-type"] = "application/json";
  }
  next();
});

app.use(express.json({ type: ["application/json", "text/plain", "*/*"] }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: err.message || "Internal server error" });
});

export default app;
