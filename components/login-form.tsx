"use client";

import { useActionState } from "react";
import { authenticate } from "@/app/lib/actions";

export function LoginForm() {
  const [errorMessage, formAction, isPending] = useActionState(authenticate, undefined);
  return (
    <form action={formAction} className="mt-8 space-y-6">
      <div>
        <label htmlFor="email" className="mb-2 block font-medium">Email</label>
        <input id="email" type="email" name="email" autoComplete="username" maxLength={254} required className="form-input" />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block font-medium">Password</label>
        <input id="password" type="password" name="password" autoComplete="current-password" minLength={6} required className="form-input" />
      </div>
      <button disabled={isPending} aria-disabled={isPending} type="submit" className="primary-button w-full">
        {isPending ? "Signing in..." : "Sign In"}
      </button>
      {errorMessage && <p role="alert" className="text-red-800">{errorMessage}</p>}
    </form>
  );
}
