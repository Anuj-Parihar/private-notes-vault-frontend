// DEPRECATED: This file is a compatibility alias for `NoteCard.jsx`.
// Please update imports to use `../components/NoteCard` and remove this file when ready.
import NoteCard from "./NoteCard";

if (process.env.NODE_ENV !== "production") {
  // eslint-disable-next-line no-console
  console.warn("Importing 'NoeCard' is deprecated; import 'NoteCard' instead.");
}

export default NoteCard;
