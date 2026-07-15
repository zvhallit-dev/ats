import Link from "next/link";
import { ApiError } from "@/lib/api";
import { Button } from "./Button";

export function ResourceError({
  error,
  backHref,
  backLabel,
  onRetry,
}: {
  error: Error;
  backHref: string;
  backLabel: string;
  onRetry: () => void;
}) {
  const notFound = error instanceof ApiError && error.status === 404;

  return (
    <div className="flex flex-col gap-4">
      <Link href={backHref} className="w-fit text-sm text-text-3 hover:text-text">
        ← {backLabel}
      </Link>
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface-2 px-6 py-14 text-center">
        <p className="text-sm font-medium text-text">{notFound ? "Not found" : "Something went wrong"}</p>
        <p className="max-w-sm text-sm text-text-3">
          {notFound
            ? "This record doesn't exist, or may have been removed."
            : error.message || "Could not load this page. Please try again."}
        </p>
        {!notFound && (
          <Button variant="secondary" onClick={onRetry} className="mt-2">
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}
