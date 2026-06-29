import express from "express";
import { PORT } from "./config";
import { authRouter } from "./modules/auth";
import { errorHandler } from "./middleware";
import connectDB from "./DB/db.connection";
import { redisService } from "./common/services";
import { userRouter } from "./modules/user";
import cors from "cors";

export const bootstrap = async () => {
  const app: express.Express = express();

  app.use(express.json(), cors());

  app.get("/", (req: express.Request, res: express.Response) => {
    res.status(200).json({
      message: "Main Page",
    });
  });

  app.get("/*dummy", (req: express.Request, res: express.Response) => {
    res.status(404).json({
      message: "Invalid Routing",
    });
  });

  // Auth Routes
  app.use("/auth", authRouter);

  // User Routes
  app.use("/user", userRouter);

  // Error Handler
  app.use(errorHandler);

  // DB Connection
  await connectDB();

  // Redis Connection
  await redisService.connect();

  // Server Listen
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}🚀`);
  });

  console.log("App bootstraped Successfully💮");
};
