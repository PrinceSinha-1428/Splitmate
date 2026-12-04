import { NextFunction, Request, Response } from "express";
import {
  createExpense,
  deleteExpense,
  getExpenseDetails,
  getExpensesCreatedByUser,
  getExpensesSharedWithUser,
} from "../services/expense.service";

function getCurrentUserId(req: Request): string {
  if (!req.user?.id) {
    throw new Error("Authenticated user ID is missing");
  }

  return req.user.id;
}

export async function createExpenseController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const {
      description,
      totalAmount,
      currencyCode,
      expenseDate,
      notes,
      participantIds,
    } = req.body;

    if (
      typeof description !== "string" ||
      !Array.isArray(participantIds)
    ) {
      res.status(400).json({
        message: "Description and participantIds are required",
      });
      return;
    }

    const result = await createExpense(getCurrentUserId(req), {
      description,
      totalAmount,
      currencyCode,
      expenseDate,
      notes,
      participantIds,
    });

    res.status(201).json({
      message: "Expense created and split successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function createdExpensesController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const expenses = await getExpensesCreatedByUser(
      getCurrentUserId(req)
    );

    return res.status(200).json({ expenses });
  } catch (error) {
    next(error);
  }
}

export async function sharedExpensesController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const expenses = await getExpensesSharedWithUser(
      getCurrentUserId(req)
    );

    return res.status(200).json({ expenses });
  } catch (error) {
    next(error);
  }
}

export async function expenseDetailsController(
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
 
     const expense = await getExpenseDetails(
       getCurrentUserId(req),
       expenseId
     );
 
     res.status(200).json({ expense });
   } catch (error) {
     next(error);
   }
 }
 
 export async function deleteExpenseController(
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
 
     const result = await deleteExpense(
       getCurrentUserId(req),
       expenseId
     );
 
     res.status(200).json(result);
   } catch (error) {
     next(error);
   }
 }