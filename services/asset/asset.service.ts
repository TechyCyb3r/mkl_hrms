import Asset from "@/models/Asset";
import Employee from "@/models/Employee";
import User from "@/models/User";
import Notification from "@/models/Notification";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { sendNotificationEmail } from "@/utils/email/notification.template";
import { CreateAssetInput, UpdateAssetInput } from "@/schemas/module.schemas";

/**
 * Send email + in-app notification to the employee assigned this asset.
 */
async function notifyAssignee(asset: any) {
  try {
    if (!asset.assignedTo) return;

    const employee = await Employee.findById(asset.assignedTo).lean();
    if (!employee || !employee.userId) return;

    // Resolve the assigned user's email from the User model
    const user = await User.findById(employee.userId).select("email firstName lastName").lean();
    if (!user || !user.email) return;

    const title = `New Asset Assigned: ${asset.name}`;
    const message = [
      `Asset "${asset.name}" (${asset.type}) has been assigned to you.`,
      `Serial Number: ${asset.serialNumber || "N/A"}`,
      `Condition: ${asset.condition}`,
      `Status: ${asset.status}`,
      "Please take care of this asset and report any issues.",
    ].join("\n");

    // In-app notification
    await Notification.create({
      userId: user._id,
      title,
      message,
      type: "ASSET",
    });

    // Email to the assigned user
    await sendNotificationEmail({
      to: user.email,
      title,
      message,
      type: "ASSET",
    });

    console.log(`Asset notification sent to ${user.email} for asset "${asset.name}"`);
  } catch (error) {
    console.error("Failed to send asset notification:", error);
  }
}

export async function createAssetService(data: CreateAssetInput, userId: string, companyId?: string) {
  if (companyId && data.assignedTo && !(await Employee.exists({ _id: data.assignedTo, companyId }))) {
    throw new AppError("Employee not found.", 404);
  }
  const asset = await Asset.create({
    ...data,
    companyId,
    ...(data.purchaseDate ? { purchaseDate: new Date(data.purchaseDate) } : {}),
    createdBy: userId,
    updatedBy: userId,
  });

  // Notify the assigned employee about the new asset
  if (asset.assignedTo) {
    await notifyAssignee(asset);
  }

  return asset;
}

export async function getAssetsService(options: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  condition?: string;
  employeeId?: string;
  companyId?: string;
}) {
  const { page, limit, search, status, condition, employeeId, companyId } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({ page, limit });
  const query: Record<string, unknown> = companyId ? { companyId } : {};
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { type: { $regex: search, $options: "i" } },
      { serialNumber: { $regex: search, $options: "i" } },
    ];
  }
  if (status) query.status = status;
  if (condition) query.condition = condition;
  if (employeeId) query.assignedTo = employeeId;

  const [items, total] = await Promise.all([
    Asset.find(query)
      .populate({
        path: "assignedTo",
        populate: {
          path: "userId",
          select: "firstName lastName email profileImage",
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Asset.countDocuments(query),
  ]);
  return { items, pagination: getPaginationMeta(total, pageValue, limitValue) };
}

export async function getAssetService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const asset = await Asset.findOne(query)
    .populate({
      path: "assignedTo",
      populate: {
        path: "userId",
        select: "firstName lastName email profileImage",
      },
    })
    .lean();
  if (!asset) throw new AppError("Asset not found.", 404);
  return asset;
}

export async function updateAssetService(id: string, data: UpdateAssetInput, userId: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  if (companyId && data.assignedTo && !(await Employee.exists({ _id: data.assignedTo, companyId }))) throw new AppError("Employee not found.", 404);
  const oldAsset = await Asset.findOne(query);
  if (!oldAsset) throw new AppError("Asset not found.", 404);

  const asset = await Asset.findOneAndUpdate(
    query,
    {
      ...data,
      ...(data.purchaseDate ? { purchaseDate: new Date(data.purchaseDate) } : {}),
      updatedBy: userId,
    },
    { new: true }
  );

  // Notify newly assigned employee when assignment changed
  if (
    data.assignedTo &&
    (!oldAsset.assignedTo || oldAsset.assignedTo.toString() !== data.assignedTo)
  ) {
    await notifyAssignee(asset);
  }

  return asset;
}

export async function deleteAssetService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const asset = await Asset.findOneAndDelete(query);
  if (!asset) throw new AppError("Asset not found.", 404);
  return { id };
}
