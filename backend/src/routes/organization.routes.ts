import { Router } from "express";
import { hierarchyController } from "../controllers/hierarchy.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.get(
  "/tree",
  authenticate,
  authorize("organization:view"),
  asyncHandler(hierarchyController.getTree)
);

export default router;
