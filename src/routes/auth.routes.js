import express from "express";
import {
  getMe,
  userLogin,
  userLogout,
  userRegister,
} from "../controllers/auth.controller.js";
import { authUser } from "../middlewares/auth.middleware.js";

const authRouter = express.Router();

authRouter.post("/register", userRegister);
authRouter.post("/login", userLogin);
authRouter.get("/logout", userLogout);
authRouter.get("/get-me", authUser, getMe);

export default authRouter;
