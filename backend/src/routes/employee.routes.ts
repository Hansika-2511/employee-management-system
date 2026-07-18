import { Router } from "express";
import { employeeController } from "../controllers/employee.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { asyncHandler } from "../utils/asyncHandler";
import {
  assignManagerSchema,
  createEmployeeSchema,
  employeeIdParamsSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from "../validators/employee.schema";

const router = Router();
router.use(authenticate);

router.get(
  "/",
  authorize("employees:list"),
  validate(listEmployeesQuerySchema, "query"),
  asyncHandler(employeeController.list)
);
router.post("/import", authorize("employees:import"), asyncHandler(employeeController.importCsv));
router.post(
  "/",
  authorize("employees:create"),
  validate(createEmployeeSchema, "body"),
  asyncHandler(employeeController.create)
);
router.get(
  "/:id/reportees",
  authorize("employees:view"),
  validate(employeeIdParamsSchema, "params"),
  asyncHandler(employeeController.getReportees)
);
router.patch(
  "/:id/manager",
  authorize("employees:assign_manager"),
  validate(employeeIdParamsSchema, "params"),
  validate(assignManagerSchema, "body"),
  asyncHandler(employeeController.assignManager)
);
router.get(
  "/:id",
  authorize("employees:view"),
  validate(employeeIdParamsSchema, "params"),
  asyncHandler(employeeController.getById)
);
router.put(
  "/:id",
  authorize("employees:update_self"),
  validate(employeeIdParamsSchema, "params"),
  validate(updateEmployeeSchema, "body"),
  asyncHandler(employeeController.update)
);
router.delete(
  "/:id",
  authorize("employees:delete"),
  validate(employeeIdParamsSchema, "params"),
  asyncHandler(employeeController.remove)
);

export default router;
