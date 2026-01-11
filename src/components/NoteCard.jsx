import { Link } from "react-router-dom";

export default function NoteCard({ note, onDelete }) {
  return (
    <article className="bg-neutral-800 p-5 rounded-lg hover:shadow-md transition-all duration-150 h-full">
      <div className="flex flex-col h-full">
        <div className="flex items-start justify-between gap-3">
          <Link to={`/note/${note.id}`} className="flex-1">
            <h3 className="font-semibold text-neutral-100 text-lg truncate">
              {note.title}
            </h3>
            {note.content && (
              <p className="mt-2 text-sm text-neutral-200">
                {note.content}
              </p>
            )}
          </Link>

          <div className="ml-3 flex-shrink-0">
            <button onClick={onDelete} className="text-red-400 hover:underline text-sm">
              Delete
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-neutral-400">
          <span>{note.updated_at ? new Date(note.updated_at).toLocaleDateString() : ""}</span>
          <span className="hidden sm:inline">Tap to open • Quick preview</span>
        </div>
      </div>
    </article>
  );
}
