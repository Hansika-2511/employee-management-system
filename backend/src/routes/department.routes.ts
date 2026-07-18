import { Router } from "express";
import { departmentController } from "../controllers/department.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { asyncHandler } from "../utils/asyncHandler";
import { createDepartmentSchema } from "../validators/department.schema";

const router = Router();
router.use(authenticate);

router.get("/", authorize("departments:view"), asyncHandler(departmentController.list));
router.post(
  "/",
  authorize("departments:manage"),
  validate(createDepartmentSchema, "body"),
  asyncHandler(departmentController.create)
);

export default router;
