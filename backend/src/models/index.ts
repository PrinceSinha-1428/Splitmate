import {
   DataTypes,
   Model,
   Optional,
 } from "sequelize";
 
 import { sequelize } from "../config/database";
 
 /* ==================== USERS ==================== */
 
 interface UserAttributes {
   id: string;
   name: string;
   email: string;
   passwordHash: string;
   createdAt?: Date;
   updatedAt?: Date;
 }
 
 type UserCreationAttributes = Optional<
   UserAttributes,
   "id" | "createdAt" | "updatedAt"
 >;
 
 export class User
   extends Model<UserAttributes, UserCreationAttributes>
   implements UserAttributes
 {
   declare id: string;
   declare name: string;
   declare email: string;
   declare passwordHash: string;
   declare createdAt: Date;
   declare updatedAt: Date;
 }
 
 User.init(
   {
     id: {
       type: DataTypes.UUID,
       defaultValue: DataTypes.UUIDV4,
       primaryKey: true,
     },
     name: {
       type: DataTypes.STRING(100),
       allowNull: false,
     },
     email: {
       type: DataTypes.STRING(255),
       allowNull: false,
       unique: true,
     },
     passwordHash: {
       type: DataTypes.STRING,
       allowNull: false,
       field: "password_hash",
     },
   },
   {
     sequelize,
     tableName: "users",
     timestamps: true,
     underscored: true,
   }
 );
 
 /* ==================== FRIEND REQUESTS ==================== */
 
 interface FriendRequestAttributes {
   id: string;
   senderId: string;
   receiverId: string;
   status: "pending" | "accepted" | "declined" | "cancelled";
   createdAt?: Date;
   updatedAt?: Date;
 }
 
 type FriendRequestCreationAttributes = Optional<
   FriendRequestAttributes,
   "id" | "status" | "createdAt" | "updatedAt"
 >;
 
 export class FriendRequest
   extends Model<
     FriendRequestAttributes,
     FriendRequestCreationAttributes
   >
   implements FriendRequestAttributes
 {
   declare id: string;
   declare senderId: string;
   declare receiverId: string;
   declare status: "pending" | "accepted" | "declined" | "cancelled";
   declare createdAt: Date;
   declare updatedAt: Date;
 }
 
 FriendRequest.init(
   {
     id: {
       type: DataTypes.UUID,
       defaultValue: DataTypes.UUIDV4,
       primaryKey: true,
     },
     senderId: {
       type: DataTypes.UUID,
       allowNull: false,
       field: "sender_id",
     },
     receiverId: {
       type: DataTypes.UUID,
       allowNull: false,
       field: "receiver_id",
     },
     status: {
       type: DataTypes.ENUM(
         "pending",
         "accepted",
         "declined",
         "cancelled"
       ),
       allowNull: false,
       defaultValue: "pending",
     },
   },
   {
     sequelize,
     tableName: "friend_requests",
     timestamps: true,
     underscored: true,
   }
 );
 
 /* ==================== FRIENDSHIPS ==================== */
 
 interface FriendshipAttributes {
   id: string;
   userLowId: string;
   userHighId: string;
   createdAt?: Date;
 }
 
 type FriendshipCreationAttributes = Optional<
   FriendshipAttributes,
   "id" | "createdAt"
 >;
 
 export class Friendship
   extends Model<
     FriendshipAttributes,
     FriendshipCreationAttributes
   >
   implements FriendshipAttributes
 {
   declare id: string;
   declare userLowId: string;
   declare userHighId: string;
   declare createdAt: Date;
 }
 
 Friendship.init(
   {
     id: {
       type: DataTypes.UUID,
       defaultValue: DataTypes.UUIDV4,
       primaryKey: true,
     },
     userLowId: {
       type: DataTypes.UUID,
       allowNull: false,
       field: "user_low_id",
     },
     userHighId: {
       type: DataTypes.UUID,
       allowNull: false,
       field: "user_high_id",
     },
   },
   {
     sequelize,
     tableName: "friendships",
     timestamps: true,
     updatedAt: false,
     underscored: true,
     indexes: [
       {
         unique: true,
         fields: ["user_low_id", "user_high_id"],
       },
     ],
   }
 );
 
 /* ==================== EXPENSES ==================== */
 
 interface ExpenseAttributes {
   id: string;
   createdByUserId: string;
   description: string;
   totalAmount: string;
   currencyCode: string;
   expenseDate: Date;
   notes: string | null;
   createdAt?: Date;
   updatedAt?: Date;
 }
 
 type ExpenseCreationAttributes = Optional<
   ExpenseAttributes,
   | "id"
   | "currencyCode"
   | "expenseDate"
   | "notes"
   | "createdAt"
   | "updatedAt"
 >;
 
 export class Expense
   extends Model<ExpenseAttributes, ExpenseCreationAttributes>
   implements ExpenseAttributes
 {
   declare id: string;
   declare createdByUserId: string;
   declare description: string;
   declare totalAmount: string;
   declare currencyCode: string;
   declare expenseDate: Date;
   declare notes: string | null;
   declare createdAt: Date;
   declare updatedAt: Date;
 }
 
 Expense.init(
   {
     id: {
       type: DataTypes.UUID,
       defaultValue: DataTypes.UUIDV4,
       primaryKey: true,
     },
     createdByUserId: {
       type: DataTypes.UUID,
       allowNull: false,
       field: "created_by_user_id",
     },
     description: {
       type: DataTypes.STRING(200),
       allowNull: false,
     },
     totalAmount: {
       type: DataTypes.DECIMAL(12, 2),
       allowNull: false,
       field: "total_amount",
     },
     currencyCode: {
       type: DataTypes.STRING(3),
       allowNull: false,
       defaultValue: "INR",
       field: "currency_code",
     },
     expenseDate: {
       type: DataTypes.DATE,
       allowNull: false,
       defaultValue: DataTypes.NOW,
       field: "expense_date",
     },
     notes: {
       type: DataTypes.TEXT,
       allowNull: true,
     },
   },
   {
     sequelize,
     tableName: "expenses",
     timestamps: true,
     underscored: true,
   }
 );
 
 /* ==================== EXPENSE PARTICIPANTS ==================== */
 
 interface ExpenseParticipantAttributes {
   id: string;
   expenseId: string;
   userId: string;
   shareAmount: string;
   paymentStatus: "pending" | "paid";
   paymentSubmittedAt: Date | null;
   paidAt: Date | null;
   markedPaidByUserId: string | null;
   createdAt?: Date;
   updatedAt?: Date;
 }
 
 type ExpenseParticipantCreationAttributes = Optional<
   ExpenseParticipantAttributes,
   | "id"
   | "paymentStatus"
   | "paymentSubmittedAt"
   | "paidAt"
   | "markedPaidByUserId"
   | "createdAt"
   | "updatedAt"
 >;
 
 export class ExpenseParticipant
   extends Model<
     ExpenseParticipantAttributes,
     ExpenseParticipantCreationAttributes
   >
   implements ExpenseParticipantAttributes
 {
   declare id: string;
   declare expenseId: string;
   declare userId: string;
   declare shareAmount: string;
   declare paymentStatus: "pending" | "paid";
   declare paymentSubmittedAt: Date | null;
   declare paidAt: Date | null;
   declare markedPaidByUserId: string | null;
   declare createdAt: Date;
   declare updatedAt: Date;
 }
 
 ExpenseParticipant.init(
   {
     id: {
       type: DataTypes.UUID,
       defaultValue: DataTypes.UUIDV4,
       primaryKey: true,
     },
     expenseId: {
       type: DataTypes.UUID,
       allowNull: false,
       field: "expense_id",
     },
     userId: {
       type: DataTypes.UUID,
       allowNull: false,
       field: "user_id",
     },
     shareAmount: {
       type: DataTypes.DECIMAL(12, 2),
       allowNull: false,
       field: "share_amount",
     },
     paymentStatus: {
       type: DataTypes.ENUM("pending", "paid"),
       allowNull: false,
       defaultValue: "pending",
       field: "payment_status",
     },
     paymentSubmittedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "payment_submitted_at",
    },
     paidAt: {
       type: DataTypes.DATE,
       allowNull: true,
       field: "paid_at",
     },
     markedPaidByUserId: {
       type: DataTypes.UUID,
       allowNull: true,
       field: "marked_paid_by_user_id",
     },
   },
   {
     sequelize,
     tableName: "expense_participants",
     timestamps: true,
     underscored: true,
     indexes: [
       {
         unique: true,
         fields: ["expense_id", "user_id"],
       },
     ],
   }
 );
 
 /* ==================== NOTIFICATIONS ==================== */
 
 interface NotificationAttributes {
   id: string;
   recipientUserId: string;
   actorUserId: string | null;
   type: "friend_request" | "expense_added" | "payment_marked";
   entityId: string | null;
   message: string;
   isRead: boolean;
   createdAt?: Date;
 }
 
 type NotificationCreationAttributes = Optional<
   NotificationAttributes,
   "id" | "actorUserId" | "entityId" | "isRead" | "createdAt"
 >;
 
 export class Notification
   extends Model<
     NotificationAttributes,
     NotificationCreationAttributes
   >
   implements NotificationAttributes
 {
   declare id: string;
   declare recipientUserId: string;
   declare actorUserId: string | null;
   declare type: "friend_request" | "expense_added" | "payment_marked";
   declare entityId: string | null;
   declare message: string;
   declare isRead: boolean;
   declare createdAt: Date;
 }
 
 Notification.init(
   {
     id: {
       type: DataTypes.UUID,
       defaultValue: DataTypes.UUIDV4,
       primaryKey: true,
     },
     recipientUserId: {
       type: DataTypes.UUID,
       allowNull: false,
       field: "recipient_user_id",
     },
     actorUserId: {
       type: DataTypes.UUID,
       allowNull: true,
       field: "actor_user_id",
     },
     type: {
       type: DataTypes.ENUM(
         "friend_request",
         "expense_added",
         "payment_marked"
       ),
       allowNull: false,
     },
     entityId: {
       type: DataTypes.UUID,
       allowNull: true,
       field: "entity_id",
     },
     message: {
       type: DataTypes.STRING(500),
       allowNull: false,
     },
     isRead: {
       type: DataTypes.BOOLEAN,
       allowNull: false,
       defaultValue: false,
       field: "is_read",
     },
   },
   {
     sequelize,
     tableName: "notifications",
     timestamps: true,
     updatedAt: false,
     underscored: true,
   }
 );
 
 /* ==================== RELATIONSHIPS ==================== */
 
 // Friend requests
 User.hasMany(FriendRequest, {
   foreignKey: "senderId",
   as: "sentFriendRequests",
 });
 FriendRequest.belongsTo(User, {
   foreignKey: "senderId",
   as: "sender",
 });
 
 User.hasMany(FriendRequest, {
   foreignKey: "receiverId",
   as: "receivedFriendRequests",
 });
 FriendRequest.belongsTo(User, {
   foreignKey: "receiverId",
   as: "receiver",
 });
 
 // Friendships
 Friendship.belongsTo(User, {
   foreignKey: "userLowId",
   as: "userLow",
 });
 Friendship.belongsTo(User, {
   foreignKey: "userHighId",
   as: "userHigh",
 });
 
 User.hasMany(Friendship, {
   foreignKey: "userLowId",
   as: "friendshipsAsLow",
 });
 User.hasMany(Friendship, {
   foreignKey: "userHighId",
   as: "friendshipsAsHigh",
 });
 
 // Expenses
 User.hasMany(Expense, {
   foreignKey: "createdByUserId",
   as: "createdExpenses",
 });
 Expense.belongsTo(User, {
   foreignKey: "createdByUserId",
   as: "creator",
 });
 
 // Expense participants
 Expense.hasMany(ExpenseParticipant, {
   foreignKey: "expenseId",
   as: "participants",
 });
 ExpenseParticipant.belongsTo(Expense, {
   foreignKey: "expenseId",
   as: "expense",
 });
 
 User.hasMany(ExpenseParticipant, {
   foreignKey: "userId",
   as: "expenseShares",
 });
 ExpenseParticipant.belongsTo(User, {
   foreignKey: "userId",
   as: "participant",
 });
 
 // Notifications
 User.hasMany(Notification, {
   foreignKey: "recipientUserId",
   as: "notifications",
 });
 Notification.belongsTo(User, {
   foreignKey: "recipientUserId",
   as: "recipient",
 });