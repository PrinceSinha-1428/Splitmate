import { Router } from "express";
import {
  createExpenseController,
  createdExpensesController,
  deleteExpenseController,
  expenseDetailsController,
  sharedExpensesController,
} from "../controllers/expense.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const expenseRoutes = Router();

expenseRoutes.use(requireAuth);

expenseRoutes.post("/", createExpenseController);
expenseRoutes.get("/created-by-me", createdExpensesController);
expenseRoutes.get("/shared-with-me", sharedExpensesController);
expenseRoutes.get("/:expenseId", expenseDetailsController);
expenseRoutes.delete("/:expenseId", deleteExpenseController);

export default expenseRoutes;