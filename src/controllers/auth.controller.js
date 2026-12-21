const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const userModel = require("../models/user.model");
const blacklistModel = require("../models/blacklist.model");
async function userRegister(req, res) {
  try {
    const { name, email, password } = req.body;
    if (!name.trim() || !email.trim() || !password.trim()) {
      return res.status(400).json({
        message: "required fields are missing",
      });
    }

    const hash = bcrypt.hash(password, 10);
    const user = await userModel.create({
      username: name.trim(),
      email: email.trim(),
      password: hash,
    });

    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.cookie("token", token);

    res.status(201).json({
      message: "user successfully created",
      user: {
        id: user._id,
        name: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: `error while registering new user ${error}`,
    });
  }
}

async function userLogin(req, res) {
  try {
    const { email, password } = req.body;
    if (!email.trim() || !password.trim()) {
      return res.status(400).json({
        message: "required fields are missing",
      });
    }

    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(400).json({
        message: "user doesn't exist! please register.",
      });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: "password is not matching!",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.cookie("token", token);

    res.status(200).json({
      message: "user successfully logged In!",
      user: {
        id: user._id,
        name: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: `error while registering new user ${error}`,
    });
  }
}

async function userLogout(req, res) {
  try {
    const token = res.cookies.token;
    if (token) {
      await blacklistModel.create({ token });
    }

    res.clearCookie(token);

    res.status(200).json({
      message: "logout successfully!",
    });
  } catch (error) {
    return res.status(500).json({
      message: `error while registering new user ${error}`,
    });
  }
}

async function getMe(req, res) {
  const user = await userModel.findById(req.user.id);
  return res.status(200).json({
    message: "user fetched successfully",
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
    },
  });
}

module.exports = { userRegister, userLogin, userLogout, getMe };
