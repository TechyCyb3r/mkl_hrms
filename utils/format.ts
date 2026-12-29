import { format, formatDistanceToNow, parseISO } from "date-fns";

export function formatDate(date: string | Date, pattern = "MMM d, yyyy") {
  if (!date) return "-";
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, pattern);
}

export function formatDateTime(date: string | Date) {
  if (!date) return "-";
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "MMM d, yyyy h:mm a");
}

export function formatTime(date: string | Date) {
  if (!date) return "-";
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "h:mm a");
}

export function formatRelativeTime(date: string | Date) {
  if (!date) return "-";
  const d = typeof date === "string" ? parseISO(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

export function formatCurrency(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatNumber(num: number) {
  return new Intl.NumberFormat("en-US").format(num || 0);
}

export function formatCompactNumber(num: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(num || 0);
}

export function formatHours(hours: number) {
  if (!hours) return "0h";
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatFileSize(bytes: number) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function getInitials(firstName: string, lastName?: string) {
  return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
}

export function getFullName(firstName: string, lastName?: string) {
  return `${firstName} ${lastName || ""}`.trim();
}

export function formatMonthYear(month: string, year: number) {
  const date = new Date(year, parseInt(month) - 1, 1);
  return format(date, "MMMM yyyy");
}

export function getMonthName(month: string) {
  const date = new Date(2024, parseInt(month) - 1, 1);
  return format(date, "MMMM");
}
