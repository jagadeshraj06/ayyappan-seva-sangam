"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ACCESS_COOKIE,
  accessCookieOptions,
  createAccessToken,
  verifyPassword,
} from "@/lib/auth";
import { unlockSchema } from "@/lib/validations";
import type { ActionResult } from "@/lib/types";

export async function unlockApp(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const parsed = unlockSchema.safeParse({
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (!verifyPassword(parsed.data.password)) {
    return { success: false, error: "Incorrect access password" };
  }

  const token = createAccessToken();
  const jar = await cookies();
  const opts = accessCookieOptions(token);
  jar.set(opts.name, opts.value, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: opts.path,
    maxAge: opts.maxAge,
  });

  const next = (formData.get("next") as string) || "/";
  redirect(next.startsWith("/") ? next : "/");
}

export async function lockApp(): Promise<void> {
  const jar = await cookies();
  jar.delete(ACCESS_COOKIE);
  redirect("/unlock");
}
