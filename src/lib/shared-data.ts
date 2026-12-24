
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseClient } from "@/lib/firebase";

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
  attachment?: SharedAttachment;
  authorUid: string;
  authorName: string;
  createdAt: number;
  updatedAt: number;
};

export type EntryInput = {
  title: string;
  body: string;
  attachment?: SharedAttachment;
};

/**
 * Initialize Firebase lazily.
 * This prevents Firebase configuration errors during Next.js prerendering.
 */
function getDb() {
  return getFirebaseClient().db;
}

/**
 * Validate an attachment retrieved from Firestore.
 */
function isSharedAttachment(value: unknown): value is SharedAttachment {
  if (!value || typeof value !== "object") {
    return false;
  }

  const attachment = value as Record<string, unknown>;

  return (
    typeof attachment.name === "string" &&
    typeof attachment.type === "string" &&
    typeof attachment.size === "number" &&
    typeof attachment.dataUrl === "string"
  );
}

/**
 * Convert a Firestore document into a SharedEntry.
 */
function toSharedEntry(
  id: string,
  data: Record<string, unknown>,
): SharedEntry {
  return {
    id,
    title: typeof data.title === "string" ? data.title : "",
    body: typeof data.body === "string" ? data.body : "",
    ...(isSharedAttachment(data.attachment)
      ? { attachment: data.attachment }
      : {}),
    authorUid: typeof data.authorUid === "string" ? data.authorUid : "",
    authorName:
      typeof data.authorName === "string" ? data.authorName : "Us",
    createdAt:
      data.createdAt instanceof Timestamp
        ? data.createdAt.toMillis()
        : Date.now(),
    updatedAt:
      data.updatedAt instanceof Timestamp
        ? data.updatedAt.toMillis()
        : Date.now(),
  };
}

/**
 * Subscribe to entries in a collection.
 */
export function watchEntries(
  name: SharedCollection,
  onEntries: (entries: SharedEntry[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const db = getDb();

  const entriesQuery = query(
    collection(db, name),
    orderBy("createdAt", "asc"),
  );

  return onSnapshot(
    entriesQuery,
    (snapshot) => {
      const entries = snapshot.docs.map((entry) =>
        toSharedEntry(entry.id, entry.data()),
      );

      onEntries(entries);
    },
    (error) => {
      onError(error);
    },
  );
}

/**
 * Create a new entry.
 */
export async function createEntry(
  name: SharedCollection,
  authorUid: string,
  authorName: string,
  input: EntryInput,
): Promise<void> {
  const db = getDb();

  const content =
    name === "messages"
      ? {
          body: input.body,
          ...(input.attachment
            ? { attachment: input.attachment }
            : {}),
        }
      : {
          title: input.title,
          body: input.body,
        };

  await addDoc(collection(db, name), {
    ...content,
    authorUid,
    authorName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Edit an existing entry.
 */
export async function editEntry(
  name: SharedCollection,
  entryId: string,
  input: EntryInput,
): Promise<void> {
  const db = getDb();

  const content =
    name === "messages"
      ? {
          body: input.body,
        }
      : {
          title: input.title,
          body: input.body,
        };

  await updateDoc(doc(db, name, entryId), {
    ...content,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Delete an entry.
 */
export async function removeEntry(
  name: SharedCollection,
  entryId: string,
): Promise<void> {
  const db = getDb();

  await deleteDoc(doc(db, name, entryId));
}
