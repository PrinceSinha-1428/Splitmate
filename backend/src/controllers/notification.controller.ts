import { NextFunction, Request, Response } from "express";
import {
  getUnreadNotificationCount,
  getUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notification.service";

function getCurrentUserId(req: Request): string {
  if (!req.user?.id) {
    throw new Error("Authenticated user ID is missing");
  }

  return req.user.id;
}

export async function getNotificationsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const limit = Number(req.query.limit) || 30;
    const offset = Number(req.query.offset) || 0;

    const result = await getUserNotifications(
      getCurrentUserId(req),
      limit,
      offset
    );

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function unreadCountController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const count = await getUnreadNotificationCount(
      getCurrentUserId(req)
    );

    res.status(200).json({ unreadCount: count });
  } catch (error) {
    next(error);
  }
}

export async function markNotificationReadController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const notificationId = req.params.notificationId;

    if (typeof notificationId !== "string") {
      res.status(400).json({
        message: "Invalid notification ID",
      });
      return;
    }

    const notification = await markNotificationAsRead(
      getCurrentUserId(req),
      notificationId
    );

    res.status(200).json({
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    next(error);
  }
}

export async function markAllReadController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const updatedCount = await markAllNotificationsAsRead(
      getCurrentUserId(req)
    );

    res.status(200).json({
      message: "All notifications marked as read",
      updatedCount,
    });
  } catch (error) {
    next(error);
  }
}