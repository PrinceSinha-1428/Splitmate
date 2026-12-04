import { NextFunction, Request, Response } from "express";
import {
  AuthError,
  getUserById,
  loginUser,
  registerUser,
} from "../services/auth.service";

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      res.status(400).json({
        message: "Name, email, and password must be provided as strings",
      });
      return;
    }

    const result = await registerUser({
      name,
      email,
      password,
    });

    return res.status(201).json({
      message: "Account created successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      res.status(400).json({
        message: "Email and password must be provided as strings",
      });
      return;
    }

    const result = await loginUser({
      email,
      password,
    });

    return res.status(200).json({
      message: "Login successful",
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user?.id) {
      throw new AuthError("Authentication required", 401);
    }

    const user = await getUserById(req.user.id);

    res.status(200).json({
      user,
    });
  } catch (error) {
    next(error);
  }
}