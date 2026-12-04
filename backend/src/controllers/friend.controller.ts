import { Request, Response } from "express";
import * as friendService from "../services/friend.service";

function getUserId(req: Request): string {
  const userId = req.user?.id;

  if (!userId) {
    throw new Error("Authentication required");
  }

  return userId;
}

function sendError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  const status =
    message === "Authentication required"
      ? 401
      : message.includes("not found")
      ? 404
      : 400;

  return res.status(status).json({ message });
}

export async function searchUsers(req: Request, res: Response) {
  try {
    const userId = getUserId(req);
    const searchText = String(req.query.q ?? "");

    const users = await friendService.searchUsers(
      userId,
      searchText
    );
    return res.status(200).json(users);
  } catch (error) {
    return sendError(res, error);
  }
}


export async function sendRequest(req: Request, res: Response) {
  try {
    const senderId = getUserId(req);
    const { receiverId } = req.body as { receiverId?: string };

    if (!receiverId) {
      return res.status(400).json({
        message: "receiverId is required",
      });
    }

    const request = await friendService.sendFriendRequest(
      senderId,
      receiverId
    );

    return res.status(201).json({
      message: "Friend request sent",
      request,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function incomingRequests(
  req: Request,
  res: Response
) {
  try {
    const userId = getUserId(req);
    const requests = await friendService.getIncomingRequests(userId);

    return res.status(200).json(requests);
  } catch (error) {
    return sendError(res, error);
  }
}

export async function outgoingRequests(
  req: Request,
  res: Response
) {
  try {
    const userId = getUserId(req);
    const requests = await friendService.getOutgoingRequests(userId);

    return res.status(200).json(requests);
  } catch (error) {
    return sendError(res, error);
  }
}

export async function respondToRequest(
  req: Request,
  res: Response
) {
  try {
    const userId = getUserId(req);
    const { action } = req.body as {
      action?: "accept" | "decline";
    };

    if (action !== "accept" && action !== "decline") {
      return res.status(400).json({
        message: "action must be accept or decline",
      });
    }

    const result = await friendService.respondToFriendRequest(
      req.params.requestId,
      userId,
      action
    );

    return res.status(200).json(result);
  } catch (error) {
    return sendError(res, error);
  }
}

export async function listFriends(req: Request, res: Response) {
  try {
    const userId = getUserId(req);
    const friends = await friendService.getFriends(userId);

    return res.status(200).json(friends);
  } catch (error) {
    return sendError(res, error);
  }
}

export async function unfriendUserController(req: any, res: any) {
   try {
     const userId = req.user.id;
     const friendId = req.params.friendId;
 
     if (!friendId) {
       return res.status(400).json({
         message: "Friend ID is required.",
       });
     }
 
     const result = await friendService.unfriendUser(userId, friendId);
 
     return res.status(200).json(result);
   } catch (error: any) {
     if (error.message === "Friendship not found.") {
       return res.status(404).json({
         message: error.message,
       });
     }
 
     if (error.message === "You cannot unfriend yourself.") {
       return res.status(400).json({
         message: error.message,
       });
     }
 
     console.error("Unfriend error:", error);
 
     return res.status(500).json({
       message: "Unable to unfriend user.",
     });
   }
 }