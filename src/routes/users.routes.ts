import { Role } from "@prisma/client";
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/rbac.middleware";
import { validateBody, validateQuery } from "../middlewares/validate.middleware";
import { createUser, listUsers, updateUser } from "../services/user.service";
import { HttpError } from "../utils/httpError";
import { createUserSchema, updateUserSchema, userListQuerySchema } from "../validators/user.validators";

export const usersRouter = Router();

usersRouter.use(authenticate);

function getIdParam(value: string | string[] | undefined): string {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  throw new HttpError(400, "Invalid user id");
}

usersRouter.get("/", authorize(Role.ADMIN), validateQuery(userListQuerySchema), async (req, res) => {
  const result = await listUsers(res.locals.validatedQuery);
  res.status(200).json(result);
});

usersRouter.post("/", authorize(Role.ADMIN), validateBody(createUserSchema), async (req, res) => {
  const user = await createUser(req.body);
  res.status(201).json(user);
});

usersRouter.patch("/:id", authorize(Role.ADMIN), validateBody(updateUserSchema), async (req, res) => {
  const userId = getIdParam(req.params.id);
  const user = await updateUser(userId, req.body);
  res.status(200).json(user);
});
