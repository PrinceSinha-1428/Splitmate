import { Sequelize } from "sequelize";
import pg from "pg";
import { env } from "./env";

export const sequelize = new Sequelize(env.database_url, {
   dialect: 'postgres',
   dialectModule: pg,
   logging: false,
   // The hosted database drops idle connections; recycle them early and
   // retry a query once or twice instead of failing the request.
   pool: { max: 5, min: 0, idle: 10000, evict: 5000 },
   retry: {
      max: 3,
      match: [/ECONNRESET/, /ETIMEDOUT/, /Connection terminated/i],
   },
})