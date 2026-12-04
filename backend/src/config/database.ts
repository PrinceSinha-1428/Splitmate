import { Sequelize } from "sequelize";
import pg from "pg";
import { env } from "./env";

export const sequelize = new Sequelize(env.database_url, {
   dialect: 'postgres',
   dialectModule: pg,
   logging: false,
})