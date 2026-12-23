import express from "express";
import cors from "cors";
import { defaultStore } from "./store/caisseStore.js";
import { createCaisseService, AppError } from "./services/caisseService.js";
import { extractSimulatedUser } from "./middlewares/roleMiddleware.js";
import { createCaisseRouter } from "./routes/caisseRoutes.js";

export function createApp(store = defaultStore) {
  const app = express();
  const caisseService = createCaisseService(store);

  app.use(
    cors({
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
    })
  );

  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.status(200).json({
      success: true,
      message: "API Caisse Sociale opérationnelle",
    });
  });

  app.use("/api", extractSimulatedUser, createCaisseRouter(caisseService));

  app.use((err, req, res, _next) => {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        success: false,
        error: err.message,
      });
    }
    return res.status(500).json({
      success: false,
      error: "Erreur interne du serveur.",
    });
  });

  return app;
}

const app = createApp();
export default app;
