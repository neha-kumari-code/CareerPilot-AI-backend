import jwt from "jsonwebtoken";
import blacklistModel from "../models/blacklist.model.js";
export async function authUser(req, res, next) {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({
        message: "Token not provided",
      });
    }

    const isTokenBlacklisted = await blacklistModel.findOne({ token });
    if (isTokenBlacklisted) {
      return res.status(401).json({
        message: "token is invalid",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid Token",
    });
  }
}
