import { Sequelize } from "sequelize";
import { env } from "./env";

export const sequelize = new Sequelize(env.database_url, {
   dialect: 'postgres',
   logging: false,
})