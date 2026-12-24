
"use client";

import { useState, type ReactNode } from "react";
import type { User } from "firebase/auth";
import { usePrivateSession } from "@/hooks/use-private-session";

type PrivateAccessProps = {
  children: (user: User) => ReactNode;
};

export default function PrivateAccess({ children }: PrivateAccessProps) {
  const {
    status,
    user,
    error,
    denialReason,
    signInWithGoogle,
    logOut,
  } = usePrivateSession();

  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  async function handleGoogleSignIn() {
    setGoogleSubmitting(true);

    try {
      await signInWithGoogle();
    } catch {
      // The session hook exposes the Firebase error.
    } finally {
      setGoogleSubmitting(false);
    }
  }

  if (status === "checking-config" || status === "checking-access") {
    return (
      <p className="access-message" role="status">
        Checking your private space…
      </p>
    );
  }

  if (status === "error") {
    return (
      <p className="access-message" role="alert">
        {error}
      </p>
    );
  }

  if (status === "denied") {
    return (
      <section className="access-panel" aria-live="polite">
        <p>
          {denialReason === "email-unverified"
            ? "This Google account’s email isn’t verified."
            : denialReason === "email-unavailable"
              ? "Google didn’t provide an email for this account."
              : "This private space belongs to another account."}
        </p>

        <button
          className="text-button"
          type="button"
          onClick={logOut}
        >
          sign out
        </button>
      </section>
    );
  }

  if (status !== "allowed" || !user) {
    return (
      <section className="access-panel sign-in-form">
        <h1>your little world</h1>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="google-sign-in-button"
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={googleSubmitting}
        >
          <svg aria-hidden="true" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94a11.05 11.05 0 0 1-4.8 7.24l7.73 5.99c4.51-4.16 7.11-10.29 7.11-17.7Z" />
            <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.96 23.96 0 0 0 0 21.56l7.98-6.19Z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.76l-7.73-5.99c-2.14 1.44-4.89 2.29-8.17 2.29-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
          </svg>

          {googleSubmitting
            ? "continuing…"
            : "continue with Google"}
        </button>
      </section>
    );
  }

  return (
    <div className="private-content">
      <div className="private-toolbar">
        <span>{user.email}</span>
        <button
          className="text-button"
          type="button"
          onClick={logOut}
        >
          sign out
        </button>
      </div>

      {children(user)}
    </div>
  );
}
