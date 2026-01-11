import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getSingleNote, deleteNote } from "../api";
import useAuth from "../context/useAuth";
import Loader from "../components/Loader";
import ConfirmModal from "../components/ConfirmModal";
import useToast from "../context/useToast";

export default function ViewNote() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { addToast } = useToast();
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!session) return;

    (async () => {
      try {
        const data = await getSingleNote(session.access_token, id);
        setNote(data);
      } catch (err) {
        addToast(err.message || "Failed to load note", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [session, id, addToast]);

  const handleDelete = async () => {
    if (!session) return;
    try {
      await deleteNote(session.access_token, id);
      addToast("Note deleted", "success");
      navigate("/");
    } catch (err) {
      addToast(err.message || "Failed to delete", "error");
    }
  };

  if (!session) return null;
  if (loading)
    return (
      <div className="p-4">
        <Loader />
      </div>
    );
  if (!note) return <div className="p-4">Note not found</div>;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4 text-neutral-100">
      <h1 className="text-2xl font-semibold">{note.title}</h1>
      <div className="bg-neutral-800 p-4 rounded whitespace-pre-wrap text-neutral-100">
        {note.content}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 rounded border bg-neutral-700 text-neutral-100 hover:bg-neutral-600"
        >
          Back
        </button>
        <button
          onClick={() => setConfirmOpen(true)}
          className="px-4 py-2 bg-red-600 text-white rounded hover:opacity-95"
        >
          Delete
        </button>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete note"
        message={`Delete "${note.title}"? This action cannot be undone.`}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          handleDelete();
        }}
      />
    </div>
  );
}
