const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: [true, "username already is in use"],
  },
  email: {
    type: String,
    required: true,
    unique: [true, "email is already in use"],
  },
  password: {
    type: String,
    required: true,
  },
});

const userModel = mongoose.model("Users", userSchema);
module.exports = userModel;
