import { Router } from "express";
import {
   getMyPaymentListController,
  markPaidController,
  paymentSummaryController,
  respondToSettlementController,
  settleWithFriendController,
  submitPaymentController,
} from "../controllers/payment.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const paymentRoutes = Router();

paymentRoutes.use(requireAuth);

// Friend submits that they have paid.
paymentRoutes.patch(
  "/expenses/:expenseId/participants/:participantId/submit-payment",
  submitPaymentController
);

// Creator confirms that payment was received.
paymentRoutes.patch(
  "/expenses/:expenseId/participants/:participantId/paid",
  markPaidController
);

// Creator views payment summary.
paymentRoutes.get(
  "/expenses/:expenseId/summary",
  paymentSummaryController
);

paymentRoutes.get("/my-payments", requireAuth, getMyPaymentListController);

// Friend settles everything they owe to one creator.
paymentRoutes.post("/settlements/:friendId", settleWithFriendController);

// Creator accepts or rejects that friend's reported payment.
paymentRoutes.patch(
  "/settlements/:friendId",
  respondToSettlementController
);

export default paymentRoutes;