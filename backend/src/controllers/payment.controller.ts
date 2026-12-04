import { NextFunction, Request, Response } from "express";
import {
  getExpensePaymentSummary,
  markParticipantAsPaid,
  submitPayment,
  getMyPaymentList,
} from "../services/payment.service";

function getCurrentUserId(req: Request): string {
  if (!req.user?.id) {
    throw new Error("Authenticated user ID is missing");
  }

  return req.user.id;
}

// Friend reports that they have paid.
export async function submitPaymentController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const expenseId = req.params.expenseId;
    const participantId = req.params.participantId;

    if (
      typeof expenseId !== "string" ||
      typeof participantId !== "string"
    ) {
      res.status(400).json({
        message: "Invalid expense or participant ID",
      });
      return;
    }

    const result = await submitPayment(
      getCurrentUserId(req),
      expenseId,
      participantId
    );

    res.status(200).json({
      message: result.message,
      payment: result,
    });
  } catch (error) {
    next(error);
  }
}

// Expense creator confirms payment was received.
export async function markPaidController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const expenseId = req.params.expenseId;
    const participantId = req.params.participantId;

    if (
      typeof expenseId !== "string" ||
      typeof participantId !== "string"
    ) {
      res.status(400).json({
        message: "Invalid expense or participant ID",
      });
      return;
    }

    const participant = await markParticipantAsPaid(
      getCurrentUserId(req),
      expenseId,
      participantId
    );

    res.status(200).json({
      message: "Payment marked as received",
      participant,
    });
  } catch (error) {
    next(error);
  }
}

// Expense creator views payment summary.
export async function paymentSummaryController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const expenseId = req.params.expenseId;

    if (typeof expenseId !== "string") {
      res.status(400).json({
        message: "Invalid expense ID",
      });
      return;
    }

    const summary = await getExpensePaymentSummary(
      getCurrentUserId(req),
      expenseId
    );

    return res.status(200).json({
      summary,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyPaymentListController(
   req: Request,
   res: Response,
   next: NextFunction
 ) {
   try {
     const userId = getCurrentUserId(req);
 
     const payments = await getMyPaymentList(userId);
 
     res.status(200).json({
       success: true,
       count: payments.length,
       data: payments,
     });
   } catch (error) {
     next(error);
   }
 }