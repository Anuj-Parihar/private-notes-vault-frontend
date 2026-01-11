const API = import.meta.env.VITE_API_URL;

async function checkRes(res) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || res.statusText || "Request failed");
  }
  if (res.status === 204) return null;
  return res.json();
}

export const fetchNotes = async (token) => {
  const res = await fetch(`${API}/api/notes`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return checkRes(res);
};

export const createNote = async (token, note) => {
  const res = await fetch(`${API}/api/notes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(note),
  });
  return checkRes(res);
};

export const deleteNote = async (token, id) => {
  const res = await fetch(`${API}/api/notes/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  return checkRes(res);
};

export const getSingleNote = async (token, id) => {
  const res = await fetch(`${API}/api/notes/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return checkRes(res);
};

export const initNotes = async (token) => {
  const res = await fetch(`${API}/api/notes/init`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return checkRes(res);
};
