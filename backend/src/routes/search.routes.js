import { getSearchSuggestions } from "../services/searchSuggestions.service.js";
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { searchController } from "../controllers/search.controller.js";

const router = Router();

router.get("/", authenticate, searchController);

router.get("/suggestions", authenticate, async (req, res, next) => {
  try {
    const data = await getSearchSuggestions(req.user.id || req.user._id);
    res.set("Cache-Control", "private, no-store").json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

export default router;
