import { Router } from "express";
import * as friendController from "../controllers/friend.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const friendRoutes = Router();

friendRoutes.use(requireAuth);

friendRoutes.get("/search", friendController.searchUsers);
friendRoutes.post("/requests", friendController.sendRequest);

friendRoutes.get("/requests/incoming", friendController.incomingRequests);
friendRoutes.get("/requests/outgoing", friendController.outgoingRequests);

friendRoutes.patch(
  "/requests/:requestId",
  friendController.respondToRequest
);

friendRoutes.delete("/:friendId", friendController.unfriendUserController);

friendRoutes.get("/", friendController.listFriends);

export default friendRoutes;