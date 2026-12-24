
"use client";

import { useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { getFirebaseClient } from "@/lib/firebase";

const OWNER_EMAIL = "jhaverisneha3@gmail.com";

type SessionStatus =
  | "checking-config"
  | "signed-out"
  | "checking-access"
  | "allowed"
  | "denied"
  | "error";

type AccessDenialReason =
  | "email-unavailable"
  | "email-unverified"
  | "not-owner"
  | null;

export function usePrivateSession() {
  const [status, setStatus] = useState<SessionStatus>("checking-config");
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [denialReason, setDenialReason] =
    useState<AccessDenialReason>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    void Promise.resolve()
      .then(() => {
        if (!active) return;

        const { auth } = getFirebaseClient();

        unsubscribe = onAuthStateChanged(auth, (currentUser) => {
          if (!active) return;

          setUser(currentUser);
          setError("");
          setDenialReason(null);

          if (!currentUser) {
            setStatus("signed-out");
            return;
          }

          setStatus("checking-access");

          if (!currentUser.email) {
            setDenialReason("email-unavailable");
            setStatus("denied");
            return;
          }

          if (!currentUser.emailVerified) {
            setDenialReason("email-unverified");
            setStatus("denied");
            return;
          }

          if (
            currentUser.email.trim().toLowerCase() !== OWNER_EMAIL
          ) {
            setDenialReason("not-owner");
            setStatus("denied");
            return;
          }

          setStatus("allowed");
        });
      })
      .catch((reason: unknown) => {
        if (!active) return;

        setError(
          reason instanceof Error
            ? reason.message
            : "Firebase configuration is missing."
        );
        setStatus("error");
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function signInWithGoogle() {
    setError("");

    try {
      const { auth } = getFirebaseClient();
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "Google sign-in failed.";

      setError(message);
      throw reason;
    }
  }

  async function logOut() {
    setError("");

    try {
      const { auth } = getFirebaseClient();
      await signOut(auth);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Sign-out failed."
      );
      setStatus("error");
    }
  }

  return {
    status,
    user,
    error,
    denialReason,
    signInWithGoogle,
    logOut,
  };
}
