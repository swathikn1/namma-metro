import "reflect-metadata";
import { DataSource } from "typeorm";
import dotenv from "dotenv";
import { Station } from "../entity/stationEntity";
import { CheckIn } from "../entity/checkInEntity";


dotenv.config();

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  synchronize: true,
  logging: false,
  entities: [Station,CheckIn],
});