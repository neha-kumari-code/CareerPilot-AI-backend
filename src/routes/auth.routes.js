const express = require("express");
const authController = require("../controllers/auth.controller");
const authRouter = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");

authRouter.post("/register", authController.userRegister);
authRouter.post("/login", authController.userLogin);
authRouter.get("/logout", authController.userLogout);
authRouter.get("/get-me", authMiddleware.authUser);

module.exports = authRouter;
