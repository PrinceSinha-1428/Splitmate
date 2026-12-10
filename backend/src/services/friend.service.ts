import { Op, Transaction } from "sequelize";
import { sequelize } from "../config/database";
import {
  Expense,
  ExpenseParticipant,
  User,
  FriendRequest,
  Friendship,
} from "../models";

export const UNSETTLED_MESSAGE =
  "You cannot unfriend this person until all expenses between you are settled.";

function getCanonicalPair(userA: string, userB: string) {
  return userA < userB
    ? { userLowId: userA, userHighId: userB }
    : { userLowId: userB, userHighId: userA };
}


export async function searchUsers(
  currentUserId: string,
  searchText: string
) {
  const normalizedSearch = searchText.trim();

  if (!normalizedSearch) {
    throw new Error("Enter a name or email to search");
  }

  return User.findAll({
    where: {
      [Op.and]: [
        {
          [Op.or]: [
            {
              name: {
                [Op.iLike]: `%${normalizedSearch}%`,
              },
            },
            {
              email: {
                [Op.iLike]: `%${normalizedSearch}%`,
              },
            },
          ],
        },
        {
          id: {
            [Op.ne]: currentUserId,
          },
        },
      ],
    },
    attributes: ["id", "name", "email"],
    limit: 20,
    order: [["name", "ASC"]],
  });
}


export async function sendFriendRequest(
  senderId: string,
  receiverId: string
) {
  if (senderId === receiverId) {
    throw new Error("You cannot send a friend request to yourself");
  }

  const receiver = await User.findByPk(receiverId);

  if (!receiver) {
    throw new Error("User not found");
  }

  const pair = getCanonicalPair(senderId, receiverId);

  const existingFriendship = await Friendship.findOne({
    where: pair,
  });

  if (existingFriendship) {
    throw new Error("You are already friends");
  }

  // If the other person already sent you a request,
  // they should accept that incoming request instead.
  const incomingRequest = await FriendRequest.findOne({
    where: {
      senderId: receiverId,
      receiverId: senderId,
      status: "pending",
    },
  });

  if (incomingRequest) {
    throw new Error("This user has already sent you a friend request");
  }

  const existingRequest = await FriendRequest.findOne({
    where: {
      senderId,
      receiverId,
    },
    order: [["createdAt", "DESC"]],
  });

  if (existingRequest?.status === "pending") {
    throw new Error("Friend request already sent");
  }

  if (existingRequest) {
    await existingRequest.update({
      status: "pending",
    });

    return existingRequest;
  }

  return FriendRequest.create({
    senderId,
    receiverId,
    status: "pending",
  });
}

export async function getIncomingRequests(userId: string) {
  return FriendRequest.findAll({
    where: {
      receiverId: userId,
      status: "pending",
    },
    include: [
      {
        model: User,
        as: "sender",
        attributes: ["id", "name", "email"],
      },
    ],
    order: [["createdAt", "DESC"]],
  });
}

export async function getOutgoingRequests(userId: string) {
  return FriendRequest.findAll({
    where: {
      senderId: userId,
      status: "pending",
    },
    include: [
      {
        model: User,
        as: "receiver",
        attributes: ["id", "name", "email"],
      },
    ],
    order: [["createdAt", "DESC"]],
  });
}

export async function respondToFriendRequest(
  requestId: string | string[],
  currentUserId: string,
  action: "accept" | "decline"
) {
  return sequelize.transaction(async (transaction: Transaction) => {
    const request = await FriendRequest.findOne({
      where: {
        id: requestId,
        receiverId: currentUserId,
        status: "pending",
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!request) {
      throw new Error("Pending friend request not found");
    }

    if (action === "decline") {
      await request.update(
        { status: "declined" },
        { transaction }
      );

      return {
        status: "declined",
        friendshipCreated: false,
      };
    }

    const pair = getCanonicalPair(
      request.senderId,
      request.receiverId
    );

    await Friendship.findOrCreate({
      where: pair,
      defaults: pair,
      transaction,
    });

    await request.update(
      { status: "accepted" },
      { transaction }
    );

    return {
      status: "accepted",
      friendshipCreated: true,
    };
  });
}

export async function getFriends(userId: string) {
  const friendships = await Friendship.findAll({
    where: {
      [Op.or]: [
        { userLowId: userId },
        { userHighId: userId },
      ],
    },
    include: [
      {
        model: User,
        as: "userLow",
        attributes: ["id", "name", "email"],
      },
      {
        model: User,
        as: "userHigh",
        attributes: ["id", "name", "email"],
      },
    ],
    order: [["createdAt", "DESC"]],
  });

  return friendships.map((friendship) => {
    const lowUser = friendship.get("userLow") as User;
    const highUser = friendship.get("userHigh") as User;

    return lowUser.id === userId ? highUser : lowUser;
  });
}

export async function unfriendUser(userId: string, friendId: string) {
   if (userId === friendId) {
     throw new Error("You cannot unfriend yourself.");
   }
 
   const { userLowId, userHighId } = getCanonicalPair(userId, friendId);
 
   const friendship = await Friendship.findOne({
     where: {
       userLowId,
       userHighId,
     },
   });
 
   if (!friendship) {
     throw new Error("Friendship not found.");
   }
 
   // Block unfriending while either person still has an unpaid share.
   const sharedExpenses = await Expense.findAll({
     where: { createdByUserId: [userId, friendId] },
     attributes: ["id", "createdByUserId"],
   });

   const myExpenseIds = sharedExpenses
     .filter((expense) => expense.createdByUserId === userId)
     .map((expense) => expense.id);
   const theirExpenseIds = sharedExpenses
     .filter((expense) => expense.createdByUserId === friendId)
     .map((expense) => expense.id);

   const unpaidShares = await ExpenseParticipant.count({
     where: {
       paymentStatus: "pending",
       [Op.or]: [
         { userId: friendId, expenseId: myExpenseIds },
         { userId, expenseId: theirExpenseIds },
       ],
     },
   });

   if (unpaidShares > 0) {
     throw new Error(UNSETTLED_MESSAGE);
   }

   await friendship.destroy();
 
   return {
     message: "Friend removed successfully.",
   };
 }