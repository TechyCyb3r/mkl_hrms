"use client";

import { UserCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/utils/format";
import { cn } from "@/lib/utils";

interface ProfileImageProps {
  src?: string | null;
  firstName?: string;
  lastName?: string;
  className?: string;
  fallback?: "initials" | "icon";
}

export function ProfileImage({
  src,
  firstName,
  lastName,
  className,
  fallback = "icon",
}: ProfileImageProps) {
  const hasImage = Boolean(src);

  return (
    <Avatar className={cn("size-10", className)}>
      {hasImage ? (
        <AvatarImage src={src || undefined} alt={`${firstName || ""} ${lastName || ""}`} />
      ) : fallback === "initials" ? (
        <AvatarFallback className="bg-primary/10 text-primary font-medium">
          {getInitials(firstName || "", lastName || "")}
        </AvatarFallback>
      ) : (
        <AvatarFallback className="bg-primary/10 text-primary">
          <UserCircle className="size-full p-1.5" />
        </AvatarFallback>
      )}
    </Avatar>
  );
}
