import { RequestHandler } from "express";
import { sendSuccess } from "../../utils/response";
import { authService } from "./auth.service";

const signup: RequestHandler = async (req, res, next) => {
  try {
    const result = await authService.signup(req.body);
    sendSuccess(res, 201, "User registered successfully", result);
  } catch (error) {
    next(error);
  }
};

const login: RequestHandler = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    sendSuccess(res, 200, "Login successful", result);
  } catch (error) {
    next(error);
  }
};

export const authController: {
  signup: RequestHandler;
  login: RequestHandler;
} = { signup, login };
