import mongoose from "mongoose";
export default async function connectToDB() {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("connected to DB");
  } catch (error) {
    console.log(error);
    throw error;
  }
}
