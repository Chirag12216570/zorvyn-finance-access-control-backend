import { Role } from "@prisma/client";
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/rbac.middleware";
import { validateQuery } from "../middlewares/validate.middleware";
import { getDashboardSummary } from "../services/dashboard.service";
import { dashboardQuerySchema } from "../validators/record.validators";

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);

dashboardRouter.get(
  "/summary",
  authorize(Role.VIEWER, Role.ANALYST, Role.ADMIN),
  validateQuery(dashboardQuerySchema),
  async (req, res) => {
    const result = await getDashboardSummary(res.locals.validatedQuery);
    res.status(200).json(result);
  }
);
