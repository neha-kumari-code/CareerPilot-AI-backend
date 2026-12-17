const express = require("express");
const cookieParser = require("cookie-parser");
app = express();

app.use(express.json());
app.use(cookieParser);
// get all routers here
const authRouter = require("./routes/auth.routes");

// using all routers
app.use("/api/auth", authRouter);

module.exports = app;
