import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-8 text-center shadow-card-lg">
        <div className="mb-6 flex items-center justify-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-deep text-sm font-bold text-white">
            X<sup className="text-[10px]">4</sup>
          </div>
          <div className="text-base font-bold text-text">
            Xperts<sup className="text-[10px]">4</sup> Recruit
          </div>
        </div>
        <h1 className="mb-1 text-lg font-semibold text-text">Sign in</h1>
        <p className="mb-6 text-sm text-text-3">Access your recruitment backoffice.</p>

        <Link href="/auth/login">
          <Button className="w-full">Sign in with Auth0</Button>
        </Link>
      </div>
    </div>
  );
}
