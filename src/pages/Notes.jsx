import { useEffect, useState, useCallback, useRef } from "react";
import { fetchNotes, createNote, deleteNote, initNotes } from "../api";
import useAuth from "../context/useAuth";
import NoteCard from "../components/NoteCard";
import Loader from "../components/Loader";
import ConfirmModal from "../components/ConfirmModal";
import useToast from "../context/useToast";

export default function Notes() {
  const { session } = useAuth();
  const { addToast } = useToast();
  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [saving, setSaving] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState(null);

  // Controlled inputs for autosave & focus mode
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [focusMode, setFocusMode] = useState(false);
  const autosaveTimer = useRef(null);
  const titleRef = useRef(null);

  const draftKey = session ? `notes-draft-${session.user.id}` : null;

  // Prevent body scroll when focus mode is active on small screens
  useEffect(() => {
    if (focusMode) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
    return () => document.body.classList.remove("overflow-hidden");
  }, [focusMode]);

  const loadNotes = useCallback(async () => {
    if (!session) return;
    setLoadingNotes(true);
    try {
      const data = await fetchNotes(session.access_token);
      setNotes(data || []);
    } catch (err) {
      addToast(err.message || "Failed to load notes", "error");
    } finally {
      setLoadingNotes(false);
    }
  }, [session, addToast]);

  useEffect(() => {
    if (!session) return;

    // Ensure the user's account is initialized (create a default note if none exists)
    // This is a small convenience to surface stored content immediately after OAuth
    (async () => {
      try {
        await initNotes(session.access_token);
      } catch (e) {
        // non-fatal — initialization may already have happened or DB could be misconfigured
      }
      // Always load notes afterwards
      await loadNotes();
    })();

    // restore draft if present
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setTitle(parsed.title || "");
        setContent(parsed.content || "");
        setDraftSavedAt(parsed.savedAt || null);
      }
    } catch (e) {
      // ignore
    }

    // listen for 'focus-new-note' events from Navbar
    const handler = () => {
      setFocusMode(true);
      setTimeout(() => titleRef.current?.focus(), 50);
    };
    window.addEventListener("focus-new-note", handler);
    return () => window.removeEventListener("focus-new-note", handler);
  }, [session, draftKey, loadNotes]);

  // Autosave to localStorage (debounced)
  useEffect(() => {
    if (!draftKey) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({ title, content, savedAt: Date.now() })
        );
        setDraftSavedAt(Date.now());
        // Avoid noisy toast notifications on every autosave; UI shows last saved time
      } catch (e) {
        // ignore
      }
    }, 800);
    return () => clearTimeout(autosaveTimer.current);
  }, [title, content, draftKey]);

  const submitNote = async (e) => {
    e?.preventDefault();
    if (!session) return;
    const t = title.trim();
    const c = content.trim();
    if (!t || !c) return addToast("Title and content are required", "error");

    setSaving(true);
    try {
      await createNote(session.access_token, { title: t, content: c });
      setTitle("");
      setContent("");
      try {
        localStorage.removeItem(draftKey);
      } catch (e) {}
      addToast("Note saved", "success");
      loadNotes();
    } catch (err) {
      addToast(err.message || "Failed to save note", "error");
    } finally {
      setSaving(false);
    }
  };

  const restoreDraft = () => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return addToast("No draft found", "info");
      const parsed = JSON.parse(raw);
      setTitle(parsed.title || "");
      setContent(parsed.content || "");
      setDraftSavedAt(parsed.savedAt || null);
      addToast("Draft restored", "success");
    } catch (e) {
      addToast("Failed to restore draft", "error");
    }
  };

  const discardDraft = () => {
    try {
      localStorage.removeItem(draftKey);
      setTitle("");
      setContent("");
      setDraftSavedAt(null);
      addToast("Draft discarded", "success");
    } catch (e) {
      addToast("Failed to discard", "error");
    }
  };

  const confirmDelete = (note) => setNoteToDelete(note);
  const onConfirmDelete = async () => {
    if (!session || !noteToDelete) return;
    try {
      await deleteNote(session.access_token, noteToDelete.id);
      addToast("Note deleted", "success");
      loadNotes();
    } catch (err) {
      addToast(err.message || "Failed to delete", "error");
    } finally {
      setNoteToDelete(null);
    }
  };

  return (
    <div
      className={`max-w-5xl mx-auto p-4 ${
        focusMode ? "space-y-4" : "space-y-6"
      }`}
    >
      <div
        className={`${
          focusMode
            ? "fixed inset-0 z-40 p-4 bg-neutral-900/95 sm:static sm:bg-transparent sm:p-0"
            : ""
        }`}
      >
        {/* mobile close while in focus mode */}
        {focusMode && (
          <div className="sm:hidden flex justify-end mb-2">
            <button
              onClick={() => setFocusMode(false)}
              aria-label="Exit focus mode"
              className="px-3 py-2 rounded bg-white/5 text-sm"
            >
              Close
            </button>
          </div>
        )}

        <form
          onSubmit={submitNote}
          className={`space-y-3 ${
            focusMode ? "bg-neutral-800 p-6 rounded text-neutral-100" : ""
          }`}
        >
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setFocusMode((s) => !s);
                  setTimeout(() => titleRef.current?.focus(), 50);
                }}
                className="px-3 py-1 rounded bg-neutral-700 hover:bg-neutral-600"
              >
                {focusMode ? "Exit focus" : "Focus"}
              </button>
              <button
                type="button"
                onClick={restoreDraft}
                className="px-3 py-1 rounded border"
              >
                Restore draft
              </button>
              <button
                type="button"
                onClick={discardDraft}
                className="px-3 py-1 rounded border"
              >
                Discard draft
              </button>
            </div>
            <div className="text-xs text-neutral-200">
              {draftSavedAt
                ? `Draft saved ${new Date(draftSavedAt).toLocaleTimeString()}`
                : "No draft"}
            </div>
          </div>

          <input
            ref={titleRef}
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-3 bg-neutral-800 text-neutral-100 rounded text-lg outline-none focus:ring-2 focus:ring-white/20"
            placeholder="Title"
            aria-label="Note title"
          />
          <textarea
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={`w-full p-3 bg-neutral-800 text-neutral-100 rounded ${
              focusMode ? "min-h-[60vh] text-lg" : "min-h-[18vh]"
            } outline-none focus:ring-2 focus:ring-white/20`}
            placeholder="Write your note..."
            aria-label="Note content"
          />
          <div className="flex flex-col sm:flex-row items-center sm:items-center gap-3">
            <button
              disabled={saving}
              onClick={submitNote}
              className={`w-full sm:w-auto px-4 py-3 rounded ${
                saving ? "opacity-60" : "bg-white text-black"
              }`}
            >
              {saving ? "Saving..." : "Save"}
            </button>
            <div className="text-sm text-neutral-300">
              Tip: use{" "}
              <kbd className="px-1 py-0.5 bg-neutral-700 text-neutral-100 rounded">
                Focus
              </kbd>{" "}
              to write distraction-free
            </div>
          </div>
        </form>
      </div>

      {loadingNotes ? (
        <div className="flex justify-center">
          <Loader />
        </div>
      ) : notes.length === 0 ? (
        <div className="p-6 bg-neutral-800 rounded text-center text-neutral-300">
          No notes yet — create a note to get started
          <div className="mt-3">
            <button
              onClick={() => setFocusMode(true)}
              className="w-full sm:w-auto px-4 py-2 bg-white text-black rounded"
            >
              Write a note
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onDelete={() => confirmDelete(note)}
            />
          ))}
        </div>
      )}
      <ConfirmModal
        open={!!noteToDelete}
        title="Delete note"
        message={`Delete "${noteToDelete?.title}"? This action cannot be undone.`}
        onCancel={() => setNoteToDelete(null)}
        onConfirm={onConfirmDelete}
      />
    </div>
  );
}
