import { NextFunction, Request, Response } from "express";
import { jwtHelpers } from "../utils/jwtHelper";

import { JwtPayload } from "jsonwebtoken";
import { JwtUserPayload } from "../types/express";

const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new Error("access denied ,Token not found");
  }
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();
  try {
    const decoded = jwtHelpers.verifyToken(token);
    console.log({ decoded });
    req.user = decoded as JwtUserPayload;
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
