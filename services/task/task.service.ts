import { Types } from "mongoose";
import Task from "@/models/Task";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { sendNotificationEmail } from "@/utils/email/notification.template";
import {
  CreateTaskInput,
  UpdateTaskInput,
} from "@/schemas/module.schemas";

export async function createTaskService(
  data: CreateTaskInput,
  userId: string,
  companyId?: string
) {
  if (companyId && !(await User.exists({ _id: data.assignedTo, companyId }))) throw new AppError("Assignee not found.", 404);
  const task = await Task.create({
    ...data,
    companyId,
    assignedBy: userId,
    dueDate: new Date(data.dueDate),
    createdBy: userId,
    updatedBy: userId,
    statusHistory: [{ status: data.status || "TODO", changedBy: userId, changedAt: new Date() }],
  });

  // Notify assigned employee
  try {
    const assignedUser = await User.findById(data.assignedTo).select(
      "email firstName lastName"
    );
    if (assignedUser) {
      await Notification.create({
        userId: assignedUser._id,
        title: `New Task: ${task.title}`,
        message: `You have been assigned a new task. Due: ${new Date(
          task.dueDate
        ).toLocaleDateString()}`,
        type: "TASK",
      });

      await sendNotificationEmail({
        to: assignedUser.email,
        title: `New Task: ${task.title}`,
        message: `You have been assigned a new task. Due: ${new Date(
          task.dueDate
        ).toLocaleDateString()}`,
        type: "TASK",
      });
    }
  } catch (error) {
    console.error("Failed to send task notification:", error);
  }

  return task;
}

export async function getTasksService(options: {
  page?: number;
  limit?: number;
  assignedTo?: string;
  status?: string;
  priority?: string;
  companyId?: string;
}) {
  const { page, limit, assignedTo, status, priority, companyId } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({
    page,
    limit,
  });

  const query: Record<string, unknown> = companyId ? { companyId } : {};

  if (assignedTo) {
    query.assignedTo = assignedTo;
  }

  if (status) {
    query.status = status;
  }

  if (priority) {
    query.priority = priority;
  }

  const [items, total] = await Promise.all([
    Task.find(query)
      .populate("assignedTo", "firstName lastName email profileImage")
      .populate("assignedBy", "firstName lastName")
      .populate("statusHistory.changedBy", "firstName lastName")
      .populate("extensionRequests.requestedBy", "firstName lastName")
      .populate("extensionRequests.reviewedBy", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Task.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}

export async function getTaskService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const task = await Task.findOne(query)
    .populate("assignedTo", "firstName lastName email profileImage")
    .populate("assignedBy", "firstName lastName")
    .populate("statusHistory.changedBy", "firstName lastName")
    .populate("extensionRequests.requestedBy", "firstName lastName")
    .populate("extensionRequests.reviewedBy", "firstName lastName")
    .lean();

  if (!task) {
    throw new AppError("Task not found.", 404);
  }

  return task;
}

export async function updateTaskService(
  id: string,
  data: UpdateTaskInput,
  userId: string
  ,companyId?: string
) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  if (companyId && data.assignedTo && !(await User.exists({ _id: data.assignedTo, companyId }))) throw new AppError("Assignee not found.", 404);
  const task = await Task.findOne(query);

  if (!task) {
    throw new AppError("Task not found.", 404);
  }

  if (data.status && data.status !== task.status) {
    task.statusHistory ??= [];
    task.statusHistory.push({ status: data.status, changedBy: new Types.ObjectId(userId), changedAt: new Date() });
  }
  Object.assign(task, data, data.dueDate ? { dueDate: new Date(data.dueDate) } : {}, { updatedBy: userId });
  await task.save();

  return task;
}

export async function updateTaskStatusService(id: string, status: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE", userId: string, companyId?: string, assignedTo?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  if (assignedTo) query.assignedTo = assignedTo;
  const task = await Task.findOne(query);
  if (!task) throw new AppError("Task not found.", 404);
  if (task.status !== status) {
    const previousStatus = task.status;
    task.status = status;
    task.updatedBy = new Types.ObjectId(userId);
    task.statusHistory ??= [];
    task.statusHistory.push({ status, changedBy: new Types.ObjectId(userId), changedAt: new Date() });
    await task.save();
    if (status === "DONE" && previousStatus !== "DONE" && task.assignedBy.toString() !== userId) {
      try {
        await Notification.create({
          userId: task.assignedBy,
          title: "Task completed",
          message: `${task.title} has been marked complete by the assignee.`,
          type: "TASK",
        });
      } catch (error) {
        console.error("Failed to notify task creator about completion:", error);
      }
    }
  }
  return getTaskService(id, companyId);
}

export async function requestTaskExtensionService(id: string, requestedDueDate: string, reason: string, userId: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id, assignedTo: userId };
  if (companyId) query.companyId = companyId;
  const task = await Task.findOne(query);
  if (!task) throw new AppError("Task not found.", 404);
  const newDueDate = new Date(requestedDueDate);
  if (Number.isNaN(newDueDate.getTime()) || newDueDate <= task.dueDate) throw new AppError("Choose a new due date later than the current deadline.", 400);
  task.extensionRequests ??= [];
  if (task.extensionRequests.some((request: { status: string }) => request.status === "PENDING")) throw new AppError("There is already a deadline extension waiting for review.", 409);
  task.extensionRequests.push({ requestedDueDate: newDueDate, reason, requestedBy: new Types.ObjectId(userId), requestedAt: new Date(), status: "PENDING" });
  await task.save();
  try {
    await Notification.create({ userId: task.assignedBy, title: "Task deadline extension requested", message: `${task.title}: an employee requested a new due date of ${newDueDate.toLocaleDateString()}.`, type: "TASK" });
  } catch (error) {
    console.error("Failed to notify admin about task extension:", error);
  }
  return getTaskService(id, companyId);
}

export async function reviewTaskExtensionService(id: string, requestId: string, status: "APPROVED" | "REJECTED", reviewNote: string | undefined, reviewerId: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const task = await Task.findOne(query);
  if (!task) throw new AppError("Task not found.", 404);
  const request = task.extensionRequests?.id(requestId);
  if (!request) throw new AppError("Deadline extension request not found.", 404);
  if (request.status !== "PENDING") throw new AppError("This extension request has already been reviewed.", 409);
  request.status = status;
  request.reviewNote = reviewNote;
  request.reviewedBy = new Types.ObjectId(reviewerId);
  request.reviewedAt = new Date();
  if (status === "APPROVED") task.dueDate = request.requestedDueDate;
  task.updatedBy = new Types.ObjectId(reviewerId);
  await task.save();
  try {
    await Notification.create({
      userId: task.assignedTo,
      title: status === "APPROVED" ? "Deadline extension approved" : "Deadline extension declined",
      message: `${task.title}: your request was ${status.toLowerCase()}${reviewNote ? `. Note: ${reviewNote}` : "."}`,
      type: "TASK",
    });
  } catch (error) {
    console.error("Failed to notify employee about task extension:", error);
  }
  return getTaskService(id, companyId);
}

export async function deleteTaskService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const task = await Task.findOneAndDelete(query);
  if (!task) {
    throw new AppError("Task not found.", 404);
  }
  return { id };
}
