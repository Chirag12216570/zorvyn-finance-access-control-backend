import { Role } from "@prisma/client";
import { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/httpError";

export function authorize(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new HttpError(403, "Insufficient permissions");
    }

    next();
  };
}
