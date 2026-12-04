import { Router } from "express";
import {
  getNotificationsController,
  markAllReadController,
  markNotificationReadController,
  unreadCountController,
} from "../controllers/notification.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const notificationRoutes = Router();

notificationRoutes.use(requireAuth);

notificationRoutes.get("/", getNotificationsController);
notificationRoutes.get("/unread-count", unreadCountController);
notificationRoutes.patch("/read-all", markAllReadController);
notificationRoutes.patch("/:notificationId/read", markNotificationReadController);

export default notificationRoutes;