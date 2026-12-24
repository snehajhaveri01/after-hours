
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";

import { getFirebaseClient } from "@/lib/firebase";

const { db } = getFirebaseClient();

export type SharedCollection = "letters" | "notes" | "messages";

export type SharedAttachment = {
  name: string;
  type: string;
  size: number;
  dataUrl: string;
};

export type SharedEntry = {
  id: string;
  title: string;
  body: string;
  authorUid: string;
  authorName: string;
  createdAt: number;
  updatedAt: number;
  attachment?: SharedAttachment;
};

export type EntryInput = {
  title: string;
  body: string;
  attachment?: SharedAttachment;
};

function toSharedEntry(
  snapshot: QueryDocumentSnapshot<DocumentData>,
): SharedEntry {
  const data = snapshot.data();

  return {
    id: snapshot.id,
    title: typeof data.title === "string" ? data.title : "",
    body: typeof data.body === "string" ? data.body : "",
    authorUid: data.authorUid ?? "",
    authorName: data.authorName ?? "",
    createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
    updatedAt: data.updatedAt?.toMillis?.() ?? Date.now(),
    ...(data.attachment ? { attachment: data.attachment } : {}),
  };
}

export async function createEntry(
  collectionName: SharedCollection,
  authorUid: string,
  authorName: string,
  input: EntryInput,
): Promise<string> {
  const entriesRef = collection(db, collectionName);

  const docRef = await addDoc(entriesRef, {
    title: input.title,
    body: input.body,
    authorUid,
    authorName,
    ...(input.attachment ? { attachment: input.attachment } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function editEntry(
  collectionName: SharedCollection,
  entryId: string,
  input: EntryInput,
): Promise<void> {
  const entryRef = doc(db, collectionName, entryId);

  await updateDoc(entryRef, {
    title: input.title,
    body: input.body,
    ...(input.attachment !== undefined
      ? { attachment: input.attachment }
      : {}),
    updatedAt: serverTimestamp(),
  });
}

export async function removeEntry(
  collectionName: SharedCollection,
  entryId: string,
): Promise<void> {
  await deleteDoc(doc(db, collectionName, entryId));
}

export function watchEntries(
  collectionName: SharedCollection,
  onEntries: (entries: SharedEntry[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const entriesRef = collection(db, collectionName);
  const entriesQuery = query(entriesRef, orderBy("createdAt", "desc"));

  return onSnapshot(
    entriesQuery,
    (snapshot) => {
      onEntries(snapshot.docs.map(toSharedEntry));
    },
    (error) => {
      onError?.(error);
    },
  );
}
