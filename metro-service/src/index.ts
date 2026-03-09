import "reflect-metadata";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { AppDataSource } from "./utils/metro-database";
import stationRoutes from "./routes/stationRoutes";
import { connectProducer } from "./kafka/producer";
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/v1/metro", stationRoutes);

const PORT = process.env.PORT || 3002;

AppDataSource.initialize()
  .then(async() => {
    console.log("Metro DB Connected");
    await connectProducer()
    app.listen(PORT, () =>
      console.log(`Metro Service running on port ${PORT}`)
    );
  })
  .catch((err) => console.error(err));