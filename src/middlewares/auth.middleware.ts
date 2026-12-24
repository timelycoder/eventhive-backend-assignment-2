import { NextFunction, Request, Response } from "express";
import { jwtHelpers } from "../utils/jwtHelper";
import { JwtUserPayload } from "../types/express";
import { AppError } from "../utils/AppError";

const verifyToken = (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.trim()) {
    next(new AppError(401, "Access denied. Token not found"));
    return;
  }

  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token) {
    next(new AppError(401, "Access denied. Token not found"));
    return;
  }

  try {
    const decoded = jwtHelpers.verifyToken(token) as JwtUserPayload;
    req.user = decoded;
    next();
  } catch {
    next(new AppError(401, "Invalid or expired token"));
  }
};

const authorizedRole = (...roles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError(401, "Access denied. Token not found"));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError(403, "Forbidden access"));
      return;
    }

    next();
  };
};

export const authMiddleware = {
  verifyToken,
  authorizedRole,
};
