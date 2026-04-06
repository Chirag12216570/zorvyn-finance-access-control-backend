import { Role } from "@prisma/client";
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/rbac.middleware";
import { validateBody, validateQuery } from "../middlewares/validate.middleware";
import { createRecord, deleteRecord, listRecords, updateRecord } from "../services/record.service";
import { HttpError } from "../utils/httpError";
import { createRecordSchema, listRecordsQuerySchema, updateRecordSchema } from "../validators/record.validators";

export const recordsRouter = Router();

recordsRouter.use(authenticate);

function getIdParam(value: string | string[] | undefined): string {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  throw new HttpError(400, "Invalid record id");
}

recordsRouter.get(
  "/",
  authorize(Role.VIEWER, Role.ANALYST, Role.ADMIN),
  validateQuery(listRecordsQuerySchema),
  async (req, res) => {
    const result = await listRecords(res.locals.validatedQuery);
    res.status(200).json(result);
  }
);

recordsRouter.post("/", authorize(Role.ADMIN), validateBody(createRecordSchema), async (req, res) => {
  const record = await createRecord(req.body, req.user!.id);
  res.status(201).json(record);
});

recordsRouter.patch("/:id", authorize(Role.ADMIN), validateBody(updateRecordSchema), async (req, res) => {
  const recordId = getIdParam(req.params.id);
  const record = await updateRecord(recordId, req.body, req.user!.id);
  res.status(200).json(record);
});

recordsRouter.delete("/:id", authorize(Role.ADMIN), async (req, res) => {
  const hardDelete = req.query.hardDelete === "true";
  const recordId = getIdParam(req.params.id);
  const response = await deleteRecord(recordId, req.user!.id, hardDelete);
  res.status(200).json(response);
});
