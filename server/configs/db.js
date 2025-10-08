import mongoose from "mongoose";

const connectDB = async () => {
  try {
    mongoose.connection.on("connected", () => console.log("Database Connected"));

    // Direkt den Wert aus .env nehmen, NICHT noch etwas anhängen
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to DB:", mongoose.connection.name);

  } catch (error) {
    console.error("DB error:", error.message);
  }
};

export default connectDB;
