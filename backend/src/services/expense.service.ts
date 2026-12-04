import {
  Expense,
  ExpenseParticipant,
  Friendship,
  Notification,
  User,
} from "../models";
import { sequelize } from "../config/database";
import { Op } from "sequelize";

export class ExpenseError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "ExpenseError";
  }
}

function getSortedUserIds(userA: string, userB: string) {
  return userA < userB
    ? { userLowId: userA, userHighId: userB }
    : { userLowId: userB, userHighId: userA };
}

function splitAmountEqually(totalAmount: number, count: number): number[] {
  // Work in paise to avoid floating-point rounding problems.
  const totalPaise = Math.round(totalAmount * 100);
  const baseShare = Math.floor(totalPaise / count);
  const remainder = totalPaise % count;

  return Array.from({ length: count }, (_, index) =>
    (baseShare + (index < remainder ? 1 : 0)) / 100
  );
}

export async function createExpense(
   creatorId: string,
   input: {
     description: string;
     totalAmount: number;
     currencyCode?: string;
     expenseDate?: string;
     notes?: string;
     participantIds: string[];
   }
 ) {
   const description = input.description?.trim();
   const totalAmount = Number(input.totalAmount);
   const participantIds = input.participantIds;
 
   if (!description) {
     throw new ExpenseError("Expense description is required", 400);
   }
 
   if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
     throw new ExpenseError("Total amount must be greater than zero", 400);
   }
 
   if (Math.round(totalAmount * 100) !== totalAmount * 100) {
     throw new ExpenseError("Amount can have at most 2 decimal places", 400);
   }
 
   if (!Array.isArray(participantIds) || participantIds.length === 0) {
     throw new ExpenseError("Select at least one friend", 400);
   }
 
   if (participantIds.includes(creatorId)) {
     throw new ExpenseError("You cannot add yourself as a participant", 400);
   }
 
   if (new Set(participantIds).size !== participantIds.length) {
     throw new ExpenseError("Duplicate participants are not allowed", 400);
   }
 
   if (input.expenseDate && Number.isNaN(Date.parse(input.expenseDate))) {
     throw new ExpenseError("Invalid expense date", 400);
   }
 
   const currencyCode = (input.currencyCode || "INR").trim().toUpperCase();
 
   if (!/^[A-Z]{3}$/.test(currencyCode)) {
     throw new ExpenseError("Currency code must be a 3-letter code", 400);
   }
 
   return sequelize.transaction(async (transaction) => {
     // Verify every selected person is an accepted friend.
     for (const friendId of participantIds) {
       const { userLowId, userHighId } = getSortedUserIds(
         creatorId,
         friendId
       );
 
       const friendship = await Friendship.findOne({
         where: { userLowId, userHighId },
         transaction,
       });
 
       if (!friendship) {
         throw new ExpenseError(
           "You can only split expenses with accepted friends",
           403
         );
       }
     }
 
     // Include the creator in the equal split.
     const allShares = splitAmountEqually(
       totalAmount,
       participantIds.length + 1
     );
 
     // Share at index 0 belongs to you (the creator).
     // Friend shares start at index 1.
     const friendShares = allShares.slice(1);
 
     const expense = await Expense.create(
       {
         createdByUserId: creatorId,
         description,
         totalAmount: totalAmount.toFixed(2),
         currencyCode,
         expenseDate: input.expenseDate
           ? new Date(`${input.expenseDate}T00:00:00.000Z`)
           : new Date(),
         notes: input.notes?.trim() || null,
       },
       { transaction }
     );
 
     const participantRows = participantIds.map((userId, index) => ({
       expenseId: expense.id,
       userId,
       shareAmount: friendShares[index].toFixed(2),
       paymentStatus: "pending" as const,
       paidAt: null,
       markedPaidByUserId: null,
     }));
 
     await ExpenseParticipant.bulkCreate(participantRows, {
       transaction,
     });
 
     const notifications = participantIds.map((userId, index) => ({
       recipientUserId: userId,
       actorUserId: creatorId,
       type: "expense_added" as const,
       entityId: expense.id,
       message: `${description}: you owe ${currencyCode} ${friendShares[index].toFixed(2)}`,
       isRead: false,
     }));
 
     await Notification.bulkCreate(notifications, {
       transaction,
     });
 
     return {
       expense,
       participants: participantRows,
     };
   });
 }

export async function getExpensesCreatedByUser(userId: string) {
  const expenses = await Expense.findAll({
    where: {
      createdByUserId: userId,
    },
    order: [["createdAt", "DESC"]],
  });

  const results = await Promise.all(
    expenses.map(async (expense) => {
      const participants = await ExpenseParticipant.findAll({
        where: { expenseId: expense.id },
      });

      return {
        ...expense.toJSON(),
        participants,
      };
    })
  );

  return results;
}

export async function getExpensesSharedWithUser(userId: string) {
   try {
     const participantRows = await ExpenseParticipant.findAll({
       where: { userId },
       order: [["createdAt", "DESC"]],
     });
 
     if (participantRows.length === 0) {
       return [];
     }
 
     const expenseIds = [
       ...new Set(
         participantRows.map((participant) =>
           String(participant.expenseId)
         )
       ),
     ];
 
     const expenses = await Expense.findAll({
       where: {
         id: {
           [Op.in]: expenseIds,
         },
       },
     });
 
     const expenseMap = new Map(
       expenses.map((expense) => [
         String(expense.id),
         expense.toJSON(),
       ])
     );
 
     // Fetch the creators' names for these expenses.
     const creatorIds = [
       ...new Set(
         expenses.map((expense) => String(expense.createdByUserId))
       ),
     ];
 
     const creators = await User.findAll({
       where: {
         id: {
           [Op.in]: creatorIds,
         },
       },
       attributes: ["id", "name"],
     });
 
     const creatorMap = new Map(
       creators.map((creator) => [
         String(creator.id),
         creator.toJSON(),
       ])
     );
 
     return participantRows
       .map((participant) => {
         const expense = expenseMap.get(
           String(participant.expenseId)
         );
 
         if (!expense) {
           return null;
         }
 
         const creator = creatorMap.get(
           String(expense.createdByUserId)
         );
 
         return {
           ...expense,
           creator: creator ?? null,
           myShare: participant.shareAmount,
           paymentStatus: participant.paymentStatus,
           paidAt: participant.paidAt,
         };
       })
       .filter((item) => item !== null);
   } catch (error) {
     console.error("[shared-with-me service error]", error);
     throw error;
   }
 }


export async function getExpenseDetails(
   userId: string,
   expenseId: string
 ) {
   const expense = await Expense.findByPk(expenseId);
 
   if (!expense) {
     throw new ExpenseError("Expense not found", 404);
   }
 
   // The creator or one of the participants can view the expense.
   const isCreator = expense.createdByUserId === userId;
 
   const myParticipation = await ExpenseParticipant.findOne({
     where: {
       expenseId,
       userId,
     },
   });
 
   if (!isCreator && !myParticipation) {
     throw new ExpenseError(
       "You are not allowed to view this expense",
       403
     );
   }
 
   const [creator, participants] = await Promise.all([
     User.findByPk(expense.createdByUserId, {
       attributes: ["id", "name", "email"],
     }),
     ExpenseParticipant.findAll({
       where: { expenseId },
       order: [["createdAt", "ASC"]],
     }),
   ]);
 
   const participantsWithUsers = await Promise.all(
     participants.map(async (participant) => {
       const user = await User.findByPk(participant.userId, {
         attributes: ["id", "name", "email"],
       });
 
       return {
         ...participant.toJSON(),
         user,
       };
     })
   );
 
   const totalPaid = participants
     .filter((participant) => participant.paymentStatus === "paid")
     .reduce(
       (sum, participant) => sum + Number(participant.shareAmount),
       0
     );
 
   const totalOutstanding = participants
     .filter((participant) => participant.paymentStatus === "pending")
     .reduce(
       (sum, participant) => sum + Number(participant.shareAmount),
       0
     );
 
   return {
     ...expense.toJSON(),
     creator,
     participants: participantsWithUsers,
     paymentSummary: {
       totalPaid: Number(totalPaid.toFixed(2)),
       totalOutstanding: Number(totalOutstanding.toFixed(2)),
     },
   };
 }
 
 export async function deleteExpense(
   creatorId: string,
   expenseId: string
 ) {
   return sequelize.transaction(async (transaction) => {
     const expense = await Expense.findOne({
       where: {
         id: expenseId,
         createdByUserId: creatorId,
       },
       transaction,
       lock: transaction.LOCK.UPDATE,
     });
 
     if (!expense) {
       throw new ExpenseError(
         "Expense not found or you are not allowed to delete it",
         404
       );
     }
 
     const participants = await ExpenseParticipant.findAll({
       where: { expenseId },
       transaction,
       lock: transaction.LOCK.UPDATE,
     });
 
     const hasPaidParticipant = participants.some(
       (participant) => participant.paymentStatus === "paid"
     );
 
     if (hasPaidParticipant) {
       throw new ExpenseError(
         "This expense cannot be deleted because a payment has already been marked as paid",
         409
       );
     }
 
     // Remove participant records first.
     await ExpenseParticipant.destroy({
       where: { expenseId },
       transaction,
     });
 
     // Remove notifications associated with this expense.
     await Notification.destroy({
       where: {
         entityId: expenseId,
         type: {
           [Op.in]: ["expense_added", "payment_marked"],
         },
       },
       transaction,
     });
 
     await expense.destroy({ transaction });
 
     return {
       expenseId,
       message: "Expense deleted successfully",
     };
   });
 }

 