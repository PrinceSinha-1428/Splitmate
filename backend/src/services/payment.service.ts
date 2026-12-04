import {
   Expense,
   ExpenseParticipant,
   Notification,
   User,
 } from "../models";
 import { sequelize } from "../config/database";
 
 export class PaymentError extends Error {
   constructor(
     message: string,
     public statusCode: number
   ) {
     super(message);
     this.name = "PaymentError";
   }
 }
 
 /**
  * Participant reports that they have paid.
  * The expense creator must still confirm receipt.
  */
 export async function submitPayment(
   userId: string,
   expenseId: string,
   participantId: string
 ) {
   return sequelize.transaction(async (transaction) => {
     const expense = await Expense.findByPk(expenseId, {
       transaction,
       lock: transaction.LOCK.UPDATE,
     });
 
     if (!expense) {
       throw new PaymentError("Expense not found", 404);
     }
 
     if (expense.createdByUserId === userId) {
       throw new PaymentError(
         "The expense creator cannot submit payment to themselves",
         400
       );
     }
 
     const participant = await ExpenseParticipant.findOne({
       where: {
         id: participantId,
         expenseId,
         userId,
       },
       transaction,
       lock: transaction.LOCK.UPDATE,
     });
 
     if (!participant) {
       throw new PaymentError(
         "You are not a participant in this expense",
         403
       );
     }
 
     if (participant.paymentStatus === "paid") {
       throw new PaymentError(
         "This payment has already been confirmed",
         409
       );
     }
 
     if (participant.paymentSubmittedAt) {
       throw new PaymentError(
         "You have already submitted this payment",
         409
       );
     }
 
     const submittedAt = new Date();
 
     await participant.update(
       {
         paymentSubmittedAt: submittedAt,
       },
       { transaction }
     );
 
     await Notification.create(
       {
         recipientUserId: expense.createdByUserId,
         actorUserId: userId,
         type: "payment_marked",
         entityId: expense.id,
         message: `A friend reported paying you for "${expense.description}"`,
         isRead: false,
       },
       { transaction }
     );
 
     return {
       participantId: participant.id,
       paymentStatus: participant.paymentStatus,
       paymentSubmittedAt: submittedAt,
       message:
         "Payment submitted. Waiting for the expense creator to confirm.",
     };
   });
 }
 
 /**
  * Expense creator confirms that the participant's payment was received.
  */
 export async function markParticipantAsPaid(
   creatorId: string,
   expenseId: string,
   participantId: string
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
       throw new PaymentError(
         "Expense not found or you are not allowed to manage it",
         404
       );
     }
 
     const participant = await ExpenseParticipant.findOne({
       where: {
         id: participantId,
         expenseId,
       },
       transaction,
       lock: transaction.LOCK.UPDATE,
     });
 
     if (!participant) {
       throw new PaymentError(
         "Participant not found for this expense",
         404
       );
     }
 
     if (participant.paymentStatus === "paid") {
       throw new PaymentError(
         "This share is already marked as paid",
         409
       );
     }
 
     if (!participant.paymentSubmittedAt) {
       throw new PaymentError(
         "The participant has not submitted a payment yet",
         400
       );
     }
 
     await participant.update(
       {
         paymentStatus: "paid",
         paidAt: new Date(),
         markedPaidByUserId: creatorId,
       },
       { transaction }
     );
 
     await Notification.create(
       {
         recipientUserId: participant.userId,
         actorUserId: creatorId,
         type: "payment_marked",
         entityId: expense.id,
         message: `Your payment for "${expense.description}" was marked as received`,
         isRead: false,
       },
       { transaction }
     );
 
     return participant;
   });
 }
 
 /**
  * Creator views payment status for an expense.
  */
 export async function getExpensePaymentSummary(
   userId: string,
   expenseId: string
 ) {
   const expense = await Expense.findOne({
     where: {
       id: expenseId,
       createdByUserId: userId,
     },
   });
 
   if (!expense) {
     throw new PaymentError(
       "Expense not found or you are not allowed to view it",
       404
     );
   }
 
   const participants = await ExpenseParticipant.findAll({
     where: { expenseId },
     order: [["createdAt", "ASC"]],
   });
 
   const totalOwed = participants.reduce(
     (sum, participant) =>
       sum + Number(participant.shareAmount),
     0
   );
 
   const totalPaid = participants
     .filter((participant) => participant.paymentStatus === "paid")
     .reduce(
       (sum, participant) =>
         sum + Number(participant.shareAmount),
       0
     );
 
   const participantSummaries = participants.map((participant) => {
     let paymentStage: "pending" | "payment_submitted" | "paid";
 
     if (participant.paymentStatus === "paid") {
       paymentStage = "paid";
     } else if (participant.paymentSubmittedAt) {
       paymentStage = "payment_submitted";
     } else {
       paymentStage = "pending";
     }
 
     return {
       id: participant.id,
       expenseId: participant.expenseId,
       userId: participant.userId,
       shareAmount: Number(participant.shareAmount),
       paymentStatus: participant.paymentStatus,
       paymentSubmittedAt: participant.paymentSubmittedAt,
       paidAt: participant.paidAt,
       markedPaidByUserId: participant.markedPaidByUserId,
       paymentStage,
     };
   });
 
   return {
     expenseId: expense.id,
     totalAmount: Number(expense.totalAmount),
     totalOwed: Number(totalOwed.toFixed(2)),
     totalPaid: Number(totalPaid.toFixed(2)),
     outstandingAmount: Number((totalOwed - totalPaid).toFixed(2)),
     participants: participantSummaries,
   };
 }

 export async function getMyPaymentList(userId: string) {
   const myShares = await ExpenseParticipant.findAll({
     where: {
       userId,
     },
     order: [["createdAt", "DESC"]],
   });
 
   if (myShares.length === 0) {
     return [];
   }
 
   const expenseIds = [...new Set(myShares.map((share) => share.expenseId))];
 
   const expenses = await Expense.findAll({
     where: {
       id: expenseIds,
     },
   });
 
   const creatorIds = [...new Set(expenses.map((expense) => expense.createdByUserId))];
 
   const creators = await User.findAll({
     where: {
       id: creatorIds,
     },
     attributes: ["id", "name", "email"],
   });
 
   const expenseMap = new Map(expenses.map((expense) => [expense.id, expense]));
   const creatorMap = new Map(creators.map((creator) => [creator.id, creator]));
 
   return myShares.map((share) => {
     const expense = expenseMap.get(share.expenseId);
 
     if (!expense) {
       return null;
     }
 
     const creator = creatorMap.get(expense.createdByUserId);
 
     let paymentStage: "pending" | "payment_submitted" | "paid";
 
     if (share.paymentStatus === "paid") {
       paymentStage = "paid";
     } else if (share.paymentSubmittedAt) {
       paymentStage = "payment_submitted";
     } else {
       paymentStage = "pending";
     }
 
     return {
       participantId: share.id,
       expenseId: expense.id,
       description: expense.description,
       totalExpenseAmount: Number(expense.totalAmount),
       myShareAmount: Number(share.shareAmount),
       currencyCode: expense.currencyCode,
       expenseDate: expense.expenseDate,
       notes: expense.notes,
       creator: creator
         ? {
             id: creator.id,
             name: creator.name,
             email: creator.email,
           }
         : null,
       paymentStatus: paymentStage,
       paymentSubmittedAt: share.paymentSubmittedAt,
       paidAt: share.paidAt,
     };
   }).filter((item) => item !== null);
 }