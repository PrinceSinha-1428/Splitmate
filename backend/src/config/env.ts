import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export const env = {
   node_env : String(process.env.NODE_ENV) as "development" | "production",
   port: Number(process.env.PORT),
   host: String(process.env.HOST),
   database_url: String(process.env.DATABASE_URL)

}