import "dotenv/config";
import cors from "cors";
import express from "express";
import analyzeRoutes from "./routes/analyzeRoutes.js";
import steamRoutes from "./routes/steamRoutes.js";

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_request, response) => {
  response.json({
    status: "ok",
    service: "steam-review-agent-lab-backend"
  });
});

app.use("/api/steam", steamRoutes);
app.use("/api/analyze", analyzeRoutes);

app.use((error, _request, response, _next) => {
  console.error(error);

  response.status(500).json({
    error: "Unexpected server error."
  });
});

app.listen(port, () => {
  console.log(`Steam Review Agent Lab backend running on port ${port}`);
});
