"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import AddCardButton from "@/components/buttons";
import PrivateAccess from "@/components/private-access";
import {
  createEntry,
  editEntry,
  removeEntry,
  watchEntries,
  type SharedEntry,
} from "@/lib/shared-data";

type GalleryWorkspaceProps = {
  collection: "letters" | "notes";
  label: string;
  itemLabel: string;
};

export default function GalleryWorkspace(props: GalleryWorkspaceProps) {
  return (
    <PrivateAccess>
      {(user) => <Gallery user={user} {...props} />}
    </PrivateAccess>
  );
}

function Gallery({
  user,
  collection,
  label,
  itemLabel,
}: GalleryWorkspaceProps & { user: User }) {
  const [entries, setEntries] = useState<SharedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<SharedEntry | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SharedEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    void Promise.resolve()
      .then(() => {
        if (!active) return;
        unsubscribe = watchEntries(
          collection,
          (nextEntries) => {
            if (!active) return;
            setEntries(nextEntries);
            setLoading(false);
          },
          (reason) => {
            if (!active) return;
            setError(reason.message);
            setLoading(false);
          },
        );
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Could not load items.");
        setLoading(false);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [collection]);

  async function saveEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input = {
      title: String(formData.get("title") ?? "").trim(),
      body: String(formData.get("body") ?? "").trim(),
    };
    if (!input.body) return;

    setSaving(true);
    setError("");
    try {
      if (editing) {
        await editEntry(collection, editing.id, input);
      } else {
        await createEntry(
          collection,
          user.uid,
          user.displayName || user.email?.split("@")[0] || itemLabel,
          input,
        );
      }
      setEditing(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Could not save ${itemLabel.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteEntry() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await removeEntry(collection, deleteTarget.id);
      setDeleteTarget(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Could not delete ${itemLabel.toLowerCase()}.`);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="gallery-content">
      <div className="gallery-toolbar">
        <AddCardButton
          accessibleLabel={`Add a ${itemLabel.toLowerCase()}`}
          onClick={() => setEditing(null)}
        />
      </div>

      {error && <p className="workspace-error" role="alert">{error}</p>}
      {loading ? (
        <p className="workspace-status" role="status">Loading {label.toLowerCase()}…</p>
      ) : entries.length === 0 ? (
        <p className="workspace-status">Nothing here yet. Add your first {itemLabel.toLowerCase()}.</p>
      ) : (
        <section className="glass-card-grid" aria-label={label}>
          {entries.map((entry) => (
            <article className="glass-card gallery-card entry-card" key={entry.id}>
              {entry.title && <h2>{entry.title}</h2>}
              <p>{entry.body}</p>
              <footer>
                <span>{entry.authorName}</span>
                <time dateTime={new Date(entry.createdAt).toISOString()}>
                  {new Date(entry.createdAt).toLocaleDateString()}
                </time>
              </footer>
              {entry.authorUid === user.uid && (
                <div className="entry-actions">
                  <button type="button" className="text-button" onClick={() => setEditing(entry)}>
                    edit
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setError("");
                      setDeleteTarget(entry);
                    }}
                  >
                    delete
                  </button>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {editing !== undefined && (
        <div className="modal-backdrop">
          <form
            className="entry-form glass-card"
            onSubmit={(event) => void saveEntry(event)}
            aria-label={`${editing ? "Edit" : "Add"} ${itemLabel.toLowerCase()}`}
          >
            <h2>{editing ? `edit ${itemLabel.toLowerCase()}` : `a new ${itemLabel.toLowerCase()}`}</h2>
            <label>
              title
              <input
                name="title"
                defaultValue={editing?.title ?? ""}
                required={collection === "letters"}
                maxLength={120}
              />
            </label>
            <label>
              {collection === "letters" ? "letter" : "note"}
              <textarea name="body" defaultValue={editing?.body ?? ""} required maxLength={10000} rows={7} />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-actions">
              <button className="text-button" type="button" onClick={() => setEditing(undefined)}>
                cancel
              </button>
              <button className="add-card-button" type="submit" disabled={saving}>
                {saving ? "saving…" : "save"}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-backdrop">
          <section
            className="confirm-dialog glass-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-entry-title"
            aria-describedby="delete-entry-description"
          >
            <h2 id="delete-entry-title">delete this {itemLabel.toLowerCase()}?</h2>
            <p id="delete-entry-description">This can’t be undone.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-actions">
              <button
                className="text-button"
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                cancel
              </button>
              <button
                className="add-card-button"
                type="button"
                onClick={() => void confirmDeleteEntry()}
                disabled={deleting}
              >
                {deleting ? "deleting…" : "delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
