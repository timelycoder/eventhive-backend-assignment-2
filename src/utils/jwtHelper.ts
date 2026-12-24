import jwt, { JwtPayload } from "jsonwebtoken";
import config from "../config";
const generateToken = (payload: JwtPayload) => {
  return jwt.sign(payload, config.jwtSecret as string, { expiresIn: "1d" });
};

const verifyToken = (token: string) => {
  return jwt.verify(token, config.jwtSecret as string);
};

export const jwtHelpers = { generateToken, verifyToken };
