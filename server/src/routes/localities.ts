import { Router } from "express";
import { LOCALITIES, searchLocalities } from "../services/geo.js";

export const localitiesRouter = Router();

localitiesRouter.get("/", (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const results = q ? searchLocalities(q) : LOCALITIES;
  return res.json({ localities: results });
});
