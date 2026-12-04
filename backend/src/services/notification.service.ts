import { Notification } from "../models";

export class NotificationError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "NotificationError";
  }
}

export async function getUserNotifications(
  userId: string,
  limit = 30,
  offset = 0
) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(offset, 0);

  const { rows, count } = await Notification.findAndCountAll({
    where: {
      recipientUserId: userId,
    },
    order: [["createdAt", "DESC"]],
    limit: safeLimit,
    offset: safeOffset,
  });

  return {
    notifications: rows,
    total: count,
    limit: safeLimit,
    offset: safeOffset,
  };
}

export async function getUnreadNotificationCount(userId: string) {
  return Notification.count({
    where: {
      recipientUserId: userId,
      isRead: false,
    },
  });
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string
) {
  const notification = await Notification.findOne({
    where: {
      id: notificationId,
      recipientUserId: userId,
    },
  });

  if (!notification) {
    throw new NotificationError("Notification not found", 404);
  }

  if (!notification.isRead) {
    await notification.update({ isRead: true });
  }

  return notification;
}

export async function markAllNotificationsAsRead(userId: string) {
  const [updatedCount] = await Notification.update(
    { isRead: true },
    {
      where: {
        recipientUserId: userId,
        isRead: false,
      },
    }
  );

  return updatedCount;
}