import { NextFunction, Request, Response } from "express";
import { jwtHelpers } from "../utils/jwtHelper";

import { JwtPayload } from "jsonwebtoken";

const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new Error("access denied ,Token not found");
  }
  try {
    const decoded = jwtHelpers.verifyToken(authHeader);
    console.log({ decoded });
    req.user = decoded as JwtPayload;
    next();
  } catch {
    throw new Error("Invalied or expired token");
  }
};

const authorizedRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new Error("forbidden access");
    }
    next();
  };
};

export const authMiddleware = {
  verifyToken,
  authorizedRole,
};
