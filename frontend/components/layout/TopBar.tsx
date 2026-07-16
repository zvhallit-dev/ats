"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";

const ROLE_LABELS = { RECRUITER: "Recruiter", BU_MANAGER: "BU Manager" } as const;

export function TopBar() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-6">
      <div />
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-sm font-medium leading-tight text-text">{user.name}</div>
          <div className="text-xs leading-tight text-text-3">{ROLE_LABELS[user.role]}</div>
        </div>
        <Avatar name={user.name} size={34} />
        <Link href="/auth/logout">
          <Button variant="ghost">Sign out</Button>
        </Link>
      </div>
    </header>
  );
}
