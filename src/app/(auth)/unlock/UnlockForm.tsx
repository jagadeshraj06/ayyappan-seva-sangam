"use client";

import { useActionState } from "react";
import { unlockApp } from "@/actions/auth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import type { ActionResult } from "@/lib/types";

const initial: ActionResult = { success: false };

export function UnlockForm({ nextPath }: { nextPath: string }) {
  const [state, action, pending] = useActionState(unlockApp, initial);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={nextPath} />
      <Input
        label="Access password"
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        placeholder="Enter private access password"
      />
      {state?.error && <Alert variant="error">{state.error}</Alert>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Unlocking…" : "Unlock"}
      </Button>
    </form>
  );
}
