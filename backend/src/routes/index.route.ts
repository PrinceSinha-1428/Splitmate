import { Router } from "express";
import authRoutes from "./auth.route";
import friendRoutes from "./friend.route";
import expenseRoutes from "./expense.route";
import paymentRoutes from "./payment.route";
import notificationRoutes from "./notification.route";

const apiRoutes = Router();

apiRoutes.use("/auth", authRoutes);
apiRoutes.use("/friends", friendRoutes);
apiRoutes.use("/expenses", expenseRoutes);
apiRoutes.use("/payments", paymentRoutes);
apiRoutes.use("/notifications", notificationRoutes);

export default apiRoutes;