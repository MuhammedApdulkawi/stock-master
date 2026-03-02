"use client";
import { AlertTriangle, Database, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";

export function StoreSetupError({ error }: { error?: string | null }) {
  const router = useRouter();

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="max-w-lg w-full text-center space-y-6 p-8">
        <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-foreground">
            Store Setup Required
          </h2>
          <p className="text-muted-foreground">
            We couldn&apos;t load or create your store. This usually means the
            database tables haven&apos;t been created yet.
          </p>
        </div>

        {error && (
          <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-4 text-sm text-start">
            <p className="font-medium text-destructive mb-1">Error details:</p>
            <p className="text-muted-foreground font-mono text-xs">{error}</p>
          </div>
        )}

        <div className="bg-muted/50 rounded-lg p-4 text-start space-y-3">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-primary mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-sm">Run the database schema</p>
              <p className="text-xs text-muted-foreground mt-1">
                Go to your{" "}
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  Supabase Dashboard
                </a>{" "}
                → SQL Editor → paste and run the contents of{" "}
                <code className="bg-muted px-1 rounded text-xs">
                  supabase/schema.sql
                </code>
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => router.refresh()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-medium"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      </div>
    </div>
  );
}
