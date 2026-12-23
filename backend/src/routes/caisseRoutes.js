import { Router } from "express";
import { requireRole } from "../middlewares/roleMiddleware.js";

export function createCaisseRouter(caisseService) {
  const router = Router();

  router.get("/dashboard", (req, res) => {
    const data = caisseService.getDashboard(req.user);
    res.status(200).json({ success: true, data });
  });

  router.get("/membres", (req, res) => {
    const data = caisseService.getMembres();
    res.status(200).json({ success: true, data });
  });

  router.get("/epargnes", (req, res) => {
    const data = caisseService.getEpargnes(req.user);
    res.status(200).json({ success: true, data });
  });

  router.post("/epargnes", requireRole(["TRESORIERE"]), (req, res, next) => {
    try {
      const data = caisseService.enregistrerEpargne(req.body, req.user);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  });

  router.get("/audit", requireRole(["TRESORIERE", "PRESIDENTE"]), (req, res, next) => {
    try {
      const data = caisseService.getAuditLogs(req.user);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
