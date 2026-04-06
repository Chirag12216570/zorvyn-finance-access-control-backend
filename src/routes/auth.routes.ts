import { Router } from "express";
import { validateBody } from "../middlewares/validate.middleware";
import { loginSchema } from "../validators/auth.validators";
import { login } from "../services/auth.service";
import { authenticate } from "../middlewares/auth.middleware";
import { getCurrentUser } from "../services/user.service";

export const authRouter = Router();

authRouter.post("/login", validateBody(loginSchema), async (req, res) => {
  const result = await login(req.body.email, req.body.password);
  res.status(200).json(result);
});

authRouter.get("/me", authenticate, async (req, res) => {
  const user = await getCurrentUser(req.user!.id);
  res.status(200).json(user);
});
