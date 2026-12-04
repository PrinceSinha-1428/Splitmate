import express, { Express, Request, Response } from "express";
import { Backend } from "./backend.class";
import { Server as HttpServer } from 'http';
import { sequelize } from "../config/database";
import '../models'
import { AuthError } from "../services/auth.service";
import apiRoutes from "../routes/index.route";
import { ExpenseError } from "../services/expense.service";
import { PaymentError } from "../services/payment.service";
import { NotificationError } from "../services/notification.service";

export class Server {
   private readonly app: Express;
   private httpServer?: HttpServer;
   constructor(private readonly backend: Backend){
      this.app = express()
   }

   private configureMiddlewares(): void {
      this.app.use(express.json());
      this.app.use(express.urlencoded({ extended: true }));
   }

   private configureErrorHandler(): void {
      this.app.use(
         (
           error: unknown,
           req: express.Request,
           res: express.Response,
           next: express.NextFunction
         ) => {
           if (error instanceof AuthError) {
             res.status(error.statusCode).json({
               message: error.message,
             });
             return;
           }

           if (error instanceof ExpenseError) {
            res.status(error.statusCode).json({
              message: error.message,
            });
            return;
          }

          if (error instanceof PaymentError) {
            res.status(error.statusCode).json({
              message: error.message,
            });
            return;
          }

          if (error instanceof NotificationError) {
            res.status(error.statusCode).json({
              message: error.message,
            });
            return;
          }
       
          // Client errors raised by Express/body-parser (malformed JSON, payload too large, ...)
          const status = (error as { status?: unknown })?.status;
          if (typeof status === "number" && status >= 400 && status < 500) {
            res.status(status).json({
              message: (error as { expose?: boolean }).expose
                ? (error as Error).message
                : "Bad request",
            });
            return;
          }

           console.error(error);
       
           res.status(500).json({
             message: "Internal server error",
           });
         }
       );
   }
   private configureRoutes(): void {
      this.app.get("/", (req: Request, res: Response) => {
         return res.status(200).json({
            success: true,
            message: "Splitwiser backend is running"
         })
      })
      this.app.use("/api", apiRoutes);
   }

   private configureGracefulShutdown(): void {
      const shutDown = (signal: string) => {
         console.log(`\n${signal} recieved, Starting graceful shutdown...`);
         if(!this.httpServer){
            process.exit(0);
         };

         this.httpServer.close(() => {
            console.log('Server Closed');
            process.exit(0);
         });
      }

      process.on('SIGTERM', () => shutDown('SIGTERM'));
      process.on('SIGINT', () => shutDown('SIGINT'));

   };

   private isBuilt = false;
   private dbReady?: Promise<void>;

   /** Configures the Express app once and returns it (used by listen() and by the Vercel function). */
   public build(): Express {
      if (!this.isBuilt) {
         this.configureMiddlewares();
         this.configureRoutes();
         this.configureErrorHandler();
         this.isBuilt = true;
      }
      return this.app;
   }

   /** Connects and syncs the database once; later calls reuse the same promise. */
   public connectDatabase(): Promise<void> {
      if (!this.dbReady) {
         this.dbReady = (async () => {
            await sequelize.authenticate();
            console.log('Connected Database Successfully');
            await sequelize.sync();
            console.log('Tables created Successfully');
         })().catch((error) => {
            this.dbReady = undefined;
            throw error;
         });
      }
      return this.dbReady;
   }

   public listen (): void {
      this.build();
      this.httpServer = this.app.listen(this.backend.port, '0.0.0.0', async () => {
         await this.connectDatabase();
         console.log(`Server is running at ${this.backend.url}`)
      });
      this.configureGracefulShutdown();
   }
}