// "use client";

// import { useEffect, useRef, useState } from "react";
// import AddCardButton from "@/components/buttons";
// import PrivateAccess from "@/components/private-access";

// type VideoEntry = { id: string; url: string; note: string; createdAt: Date };

// const cover = { width: "100%", height: "100%", objectFit: "cover" } as const;

// const formatDate = (date: Date) =>
//   date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });

// // videos are kept in this browser's IndexedDB
// type StoredEntry = { id: string; video: Blob; note: string; createdAt: Date };

// function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
//   return new Promise<T>((resolve, reject) => {
//     const open = indexedDB.open("video-journal", 1);
//     open.onupgradeneeded = () => open.result.createObjectStore("entries", { keyPath: "id" });
//     open.onerror = () => reject(open.error);
//     open.onsuccess = () => {
//       const db = open.result;
//       const tx = db.transaction("entries", mode);
//       const request = run(tx.objectStore("entries"));
//       tx.oncomplete = () => { db.close(); resolve(request.result); };
//       tx.onabort = () => { db.close(); reject(tx.error); };
//     };
//   });
// }

// export default function VideoJournal() {
//   return <PrivateAccess>{() => <Workspace />}</PrivateAccess>;
// }

// function Workspace() {
//   const [entries, setEntries] = useState<VideoEntry[]>([]);
//   const [adding, setAdding] = useState(false);
//   const [selected, setSelected] = useState<VideoEntry | null>(null);

//   const [storageError, setStorageError] = useState("");

//   useEffect(() => {
//     let active = true;
//     withStore<StoredEntry[]>("readonly", (store) => store.getAll())
//       .then((stored) => {
//         if (!active) return;
//         const loaded = stored
//           .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
//           .map(({ video, ...rest }) => ({ ...rest, url: URL.createObjectURL(video) }));
//         // keep anything saved while this was loading
//         setEntries((current) => [
//           ...current,
//           ...loaded.filter((e) => !current.some((c) => c.id === e.id)),
//         ]);
//       })
//       .catch(() => setStorageError("Couldn't load your saved memories."));
//     return () => { active = false; };
//   }, []);

//   // revoke saved URLs only when leaving the page
//   const entriesRef = useRef(entries);
//   entriesRef.current = entries;
//   useEffect(
//     () => () => entriesRef.current.forEach((e) => URL.revokeObjectURL(e.url)),
//     []
//   );

//   async function deleteEntry(entry: VideoEntry) {
//     try {
//       await withStore("readwrite", (store) => store.delete(entry.id));
//     } catch {
//       setStorageError("Couldn't delete that memory.");
//       return;
//     }
//     URL.revokeObjectURL(entry.url);
//     setEntries((current) => current.filter((e) => e.id !== entry.id));
//     setSelected(null);
//   }

//   return (
//     <div className="gallery-content">
//       <div className="gallery-toolbar">
//         {adding ? (
//           <button type="button" className="add-card-button" onClick={() => setAdding(false)}>
//             close
//           </button>
//         ) : (
//           <AddCardButton accessibleLabel="Add a video memory" onClick={() => setAdding(true)} />
//         )}
//       </div>

//       {storageError && <p className="workspace-error" role="alert">{storageError}</p>}

//       {adding ? (
//         <Recorder
//           onSave={(entry) => {
//             setEntries((current) => [entry, ...current]);
//             setAdding(false);
//           }}
//         />
//       ) : (
//         <section className="glass-card-grid" aria-label="video memories">
//           {entries.map((entry) => (
//             <button
//               key={entry.id}
//               type="button"
//               className="glass-card gallery-card"
//               style={{ position: "relative", overflow: "hidden", padding: 0, cursor: "pointer" }}
//               onClick={() => setSelected(entry)}
//               aria-label={`watch memory from ${formatDate(entry.createdAt)}`}
//             >
//               <video src={entry.url} muted playsInline preload="metadata" style={cover} />
//               <span style={{ position: "absolute", left: 16, bottom: 12, color: "#fff", textShadow: "0 1px 4px #000" }}>
//                 {formatDate(entry.createdAt)}
//               </span>
//             </button>
//           ))}
//         </section>
//       )}

//       {selected && (
//         <div className="modal-backdrop">
//           <div className="entry-form glass-card" role="dialog" aria-modal="true">
//             <video src={selected.url} controls autoPlay playsInline style={{ width: "100%", maxHeight: "60vh" }} />
//             <span>{formatDate(selected.createdAt)}</span>
//             {selected.note && <span>{selected.note}</span>}
//             <div className="form-actions">
//               <button type="button" className="text-button" onClick={() => deleteEntry(selected)}>delete</button>
//               <button type="button" className="add-card-button" onClick={() => setSelected(null)}>close</button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// function Recorder({ onSave }: { onSave: (entry: VideoEntry) => void }) {
//   const videoRef = useRef<HTMLVideoElement>(null);
//   const recorderRef = useRef<MediaRecorder | null>(null);
//   const streamRef = useRef<MediaStream | null>(null);
//   const aliveRef = useRef(true);
//   const frameRef = useRef(0);
//   const [ready, setReady] = useState(false);
//   const [recording, setRecording] = useState(false);
//   const [blob, setBlob] = useState<Blob | null>(null);
//   const [previewUrl, setPreviewUrl] = useState("");
//   const [note, setNote] = useState("");
//   const [error, setError] = useState("");

//   function stopCamera() {
//     streamRef.current?.getTracks().forEach((t) => t.stop());
//     streamRef.current = null;
//     setReady(false);
//   }

//   async function openCamera() {
//     setError("");
//     try {
//       const stream = await navigator.mediaDevices.getUserMedia({
//         video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1080 } },
//         audio: true,
//       });
//       // closed while the permission prompt was up
//       if (!aliveRef.current) return stream.getTracks().forEach((t) => t.stop());
//       streamRef.current = stream;
//       if (videoRef.current) videoRef.current.srcObject = stream;
//       setReady(true);
//     } catch {
//       setError("Couldn't open the camera. Check your browser permissions.");
//     }
//   }

//   // camera opens as soon as the frame appears
//   useEffect(() => {
//     aliveRef.current = true;
//     void openCamera();
//     return () => {
//       aliveRef.current = false;
//       cancelAnimationFrame(frameRef.current);
//       if (recorderRef.current) recorderRef.current.onstop = null;
//       streamRef.current?.getTracks().forEach((t) => t.stop());
//     };
//   }, []);

//   // drop the preview URL if it was never saved
//   const unsavedUrl = useRef("");
//   useEffect(() => () => URL.revokeObjectURL(unsavedUrl.current), []);

//   function startRecording() {
//     const camera = videoRef.current;
//     if (!streamRef.current || !camera?.videoWidth) return;
//     try {
//       // record a mirrored copy, so playback matches the live view
//       const canvas = document.createElement("canvas");
//       canvas.width = camera.videoWidth;
//       canvas.height = camera.videoHeight;
//       const ctx = canvas.getContext("2d")!;
//       ctx.translate(canvas.width, 0);
//       ctx.scale(-1, 1);
//       const draw = () => {
//         ctx.drawImage(camera, 0, 0, canvas.width, canvas.height);
//         frameRef.current = requestAnimationFrame(draw);
//       };
//       draw();
//       const mirrored = canvas.captureStream(30);
//       streamRef.current.getAudioTracks().forEach((t) => mirrored.addTrack(t));

//       const chunks: Blob[] = [];
//       const recorder = new MediaRecorder(mirrored);
//       recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
//       recorder.onstop = () => {
//         cancelAnimationFrame(frameRef.current);
//         mirrored.getVideoTracks().forEach((t) => t.stop());
//         const video = new Blob(chunks, { type: recorder.mimeType });
//         unsavedUrl.current = URL.createObjectURL(video);
//         setBlob(video);
//         setPreviewUrl(unsavedUrl.current);
//         setRecording(false);
//         stopCamera();
//       };
//       recorder.start(1000);
//       recorderRef.current = recorder;
//       setRecording(true);
//     } catch {
//       setError("Couldn't start recording.");
//     }
//   }

//   async function save() {
//     if (!blob) return;
//     const entry = { id: crypto.randomUUID(), note: note.trim(), createdAt: new Date() };
//     try {
//       await withStore("readwrite", (store) => store.put({ ...entry, video: blob }));
//     } catch {
//       setError("Couldn't save. Your browser storage may be full.");
//       return;
//     }
//     unsavedUrl.current = ""; // the gallery owns this URL now
//     onSave({ ...entry, url: previewUrl });
//   }

//   function retake() {
//     URL.revokeObjectURL(previewUrl);
//     unsavedUrl.current = "";
//     setBlob(null);
//     setPreviewUrl("");
//     void openCamera();
//   }

//   return (
//     <div style={{ width: "100%", maxWidth: 992, margin: "18px auto 0" }}>
//       <div className="glass-card" style={{ position: "relative", aspectRatio: "16 / 9", overflow: "hidden" }}>
//         {/* separate keys so the preview never inherits the live stream */}
//         {previewUrl ? (
//           <video key="preview" src={previewUrl} controls playsInline style={cover} />
//         ) : (
//           <video key="camera" ref={videoRef} style={{ ...cover, transform: "scaleX(-1)" }} autoPlay muted playsInline />
//         )}
//         {recording && <span style={{ position: "absolute", top: 16, left: 16, padding: "4px 12px", borderRadius: 999, background: "#fff", color: "#c0262d" }}>● recording</span>}
//       </div>

//       {error && <p className="workspace-error" role="alert">{error}</p>}

//       {blob ? (
//         <>
//           <textarea
//             className="glass-card"
//             style={{ width: "100%", marginTop: 16, padding: "12px 16px", font: "inherit", color: "inherit" }}
//             value={note}
//             onChange={(e) => setNote(e.target.value)}
//             placeholder="a note for this memory"
//             maxLength={1000}
//             rows={2}
//           />
//           <div className="form-actions" style={{ justifyContent: "center", marginTop: 16 }}>
//             <button type="button" className="add-card-button" onClick={retake}>retake</button>
//             <button type="button" className="add-card-button" onClick={save}>save memory</button>
//           </div>
//         </>
//       ) : (
//         <div className="form-actions" style={{ justifyContent: "center", marginTop: 16 }}>
//           {recording ? (
//             <button type="button" className="add-card-button" onClick={() => recorderRef.current?.stop()}>stop recording</button>
//           ) : ready ? (
//             <button type="button" className="add-card-button" onClick={startRecording}>start recording</button>
//           ) : (
//             <button type="button" className="add-card-button" onClick={() => void openCamera()}>open camera</button>
//           )}
//         </div>
//       )}
//     </div>
//   );
// }

"use client";

import { useEffect, useRef, useState } from "react";
import AddCardButton from "@/components/buttons";
import PrivateAccess from "@/components/private-access";

type VideoEntry = { id: string; type: string; url: string; note: string; createdAt: Date };

const cover = { width: "100%", height: "100%", objectFit: "cover" } as const;

const formatDate = (date: Date) =>
  date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });

// videos are kept in this browser's IndexedDB
type StoredEntry = { id: string; video: Blob; note: string; createdAt: Date };

function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open("video-journal", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("entries", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("entries", mode);
      const request = run(tx.objectStore("entries"));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export default function VideoJournal() {
  return <PrivateAccess>{() => <Workspace />}</PrivateAccess>;
}

function Workspace() {
  const [entries, setEntries] = useState<VideoEntry[]>([]);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<VideoEntry | null>(null);

  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    let active = true;
    withStore<StoredEntry[]>("readonly", (store) => store.getAll())
      .then((stored) => {
        if (!active) return;
        const loaded = stored
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map(({ video, ...rest }) => ({ ...rest, type: video.type, url: URL.createObjectURL(video) }));
        // keep anything saved while this was loading
        setEntries((current) => [
          ...current,
          ...loaded.filter((e) => !current.some((c) => c.id === e.id)),
        ]);
      })
      .catch(() => setStorageError("Couldn't load your saved memories."));
    return () => { active = false; };
  }, []);

  // revoke saved URLs only when leaving the page
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  useEffect(
    () => () => entriesRef.current.forEach((e) => URL.revokeObjectURL(e.url)),
    []
  );

  async function deleteEntry(entry: VideoEntry) {
    try {
      await withStore("readwrite", (store) => store.delete(entry.id));
    } catch {
      setStorageError("Couldn't delete that memory.");
      return;
    }
    URL.revokeObjectURL(entry.url);
    setEntries((current) => current.filter((e) => e.id !== entry.id));
    setSelected(null);
  }

  return (
    <div className="gallery-content">
      <div className="gallery-toolbar">
        {adding ? (
          <button type="button" className="add-card-button" onClick={() => setAdding(false)}>
            close
          </button>
        ) : (
          <AddCardButton accessibleLabel="Add a video memory" onClick={() => setAdding(true)} />
        )}
      </div>

      {storageError && <p className="workspace-error" role="alert">{storageError}</p>}

      {adding ? (
        <Recorder
          onSave={(entry) => {
            setEntries((current) => [entry, ...current]);
            setAdding(false);
          }}
        />
      ) : (
        <section className="glass-card-grid" aria-label="video memories">
          {entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="glass-card gallery-card"
              style={{ position: "relative", overflow: "hidden", padding: 0, cursor: "pointer" }}
              onClick={() => setSelected(entry)}
              aria-label={`watch memory from ${formatDate(entry.createdAt)}`}
            >
              <video src={entry.url} muted playsInline preload="metadata" style={cover} />
              <span style={{ position: "absolute", left: 16, bottom: 12, color: "#fff", textShadow: "0 1px 4px #000" }}>
                {formatDate(entry.createdAt)}
              </span>
            </button>
          ))}
        </section>
      )}

      {selected && (
        <div className="modal-backdrop">
          <div className="entry-form glass-card" role="dialog" aria-modal="true">
            <video src={selected.url} controls autoPlay playsInline style={{ width: "100%", maxHeight: "60vh" }} />
            <span>{formatDate(selected.createdAt)}</span>
            {selected.note && <span>{selected.note}</span>}
            <div className="form-actions">
              <button type="button" className="text-button" onClick={() => deleteEntry(selected)}>delete</button>
              <a
                className="text-button"
                href={selected.url}
                download={`memory-${selected.createdAt.toLocaleDateString("en-CA")}.${selected.type.includes("mp4") ? "mp4" : "webm"}`}
              >
                download
              </a>
              <button type="button" className="add-card-button" onClick={() => setSelected(null)}>close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Recorder({ onSave }: { onSave: (entry: VideoEntry) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const aliveRef = useRef(true);
  const frameRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setReady(false);
  }

  async function openCamera() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: true,
      });
      // closed while the permission prompt was up
      if (!aliveRef.current) return stream.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setReady(true);
    } catch {
      setError("Couldn't open the camera. Check your browser permissions.");
    }
  }

  // camera opens as soon as the frame appears
  useEffect(() => {
    aliveRef.current = true;
    void openCamera();
    return () => {
      aliveRef.current = false;
      cancelAnimationFrame(frameRef.current);
      if (recorderRef.current) recorderRef.current.onstop = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // drop the preview URL if it was never saved
  const unsavedUrl = useRef("");
  useEffect(() => () => URL.revokeObjectURL(unsavedUrl.current), []);

  function startRecording() {
    const camera = videoRef.current;
    if (!streamRef.current || !camera?.videoWidth) return;
    try {
      // record a mirrored copy, so playback matches the live view
      const canvas = document.createElement("canvas");
      canvas.width = camera.videoWidth;
      canvas.height = camera.videoHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      const draw = () => {
        ctx.drawImage(camera, 0, 0, canvas.width, canvas.height);
        frameRef.current = requestAnimationFrame(draw);
      };
      draw();
      const mirrored = canvas.captureStream(30);
      streamRef.current.getAudioTracks().forEach((t) => mirrored.addTrack(t));

      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(mirrored);
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = () => {
        cancelAnimationFrame(frameRef.current);
        mirrored.getVideoTracks().forEach((t) => t.stop());
        const video = new Blob(chunks, { type: recorder.mimeType });
        unsavedUrl.current = URL.createObjectURL(video);
        setBlob(video);
        setPreviewUrl(unsavedUrl.current);
        setRecording(false);
        stopCamera();
      };
      recorder.start(1000);
      recorderRef.current = recorder;
      setRecording(true);
    } catch {
      setError("Couldn't start recording.");
    }
  }

  async function save() {
    if (!blob) return;
    const entry = { id: crypto.randomUUID(), note: note.trim(), createdAt: new Date() };
    try {
      await withStore("readwrite", (store) => store.put({ ...entry, video: blob }));
    } catch {
      setError("Couldn't save. Your browser storage may be full.");
      return;
    }
    unsavedUrl.current = ""; // the gallery owns this URL now
    onSave({ ...entry, type: blob.type, url: previewUrl });
  }

  function retake() {
    URL.revokeObjectURL(previewUrl);
    unsavedUrl.current = "";
    setBlob(null);
    setPreviewUrl("");
    void openCamera();
  }

  return (
    <div style={{ width: "min(100%, 992px, max(320px, calc((100dvh - 300px) * 16 / 9)))", margin: "18px auto 0" }}>
      <div className="glass-card" style={{ position: "relative", aspectRatio: "16 / 9", overflow: "hidden" }}>
        {/* separate keys so the preview never inherits the live stream */}
        {previewUrl ? (
          <video key="preview" src={previewUrl} controls playsInline style={cover} />
        ) : (
          <video key="camera" ref={videoRef} style={{ ...cover, transform: "scaleX(-1)" }} autoPlay muted playsInline />
        )}
        {recording && <span style={{ position: "absolute", top: 16, left: 16, padding: "4px 12px", borderRadius: 999, background: "#fff", color: "#c0262d" }}>● recording</span>}
      </div>

      {error && <p className="workspace-error" role="alert">{error}</p>}

      {blob ? (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginTop: 16 }}>
          <textarea
            className="glass-card"
            style={{ flex: "1 1 200px", resize: "none", padding: "10px 16px", font: "inherit", color: "inherit" }}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="a note for this memory"
            maxLength={1000}
            rows={1}
          />
          <button type="button" className="add-card-button" onClick={retake}>retake</button>
          <button type="button" className="add-card-button" onClick={save}>save memory</button>
        </div>
      ) : (
        <div className="form-actions" style={{ justifyContent: "center", marginTop: 16 }}>
          {recording ? (
            <button type="button" className="add-card-button" onClick={() => recorderRef.current?.stop()}>stop recording</button>
          ) : ready ? (
            <button type="button" className="add-card-button" onClick={startRecording}>start recording</button>
          ) : (
            <button type="button" className="add-card-button" onClick={() => void openCamera()}>open camera</button>
          )}
        </div>
      )}
    </div>
  );
}