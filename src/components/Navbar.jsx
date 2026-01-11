import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { supabase } from "../supabase";
import useAuth from "../context/useAuth";
import useToast from "../context/useToast";

export default function Navbar() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { addToast } = useToast();

  const logout = async () => {
    try {
      await supabase.auth.signOut();
      addToast("Signed out", "success");
      navigate("/login");
    } catch (err) {
      addToast(err.message || "Sign out failed", "error");
    }
  };

  const newNote = () => {
    window.dispatchEvent(new Event("focus-new-note"));
  };

  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  return (
    <nav className="relative bg-neutral-900 text-neutral-100 px-4 md:px-6 py-3 md:py-4 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-3 font-semibold text-lg hover:opacity-90"
          title="Home"
        >
          <span className="inline-block w-8 h-8 bg-white/10 rounded flex items-center justify-center text-sm">
            NV
          </span>
          <span className="hidden sm:inline">Private Notes Vault</span>
        </button>

        <div className="flex items-center gap-3">
          {/* small-screen menu toggle */}
          <div className="sm:hidden relative">
            <button
              onClick={() => setOpen((s) => !s)}
              aria-expanded={open}
              aria-label="Open menu"
              className="p-2 rounded bg-white/5"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            {open && (
              <div
                ref={menuRef}
                className="absolute right-0 mt-2 w-44 bg-neutral-900 rounded shadow-lg p-2 z-50"
              >
                <button
                  onClick={() => {
                    newNote();
                    setOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded hover:bg-neutral-800"
                >
                  New
                </button>
                {session?.user?.email && (
                  <div className="px-3 py-2 text-sm text-neutral-200 truncate">
                    {session.user.email}
                  </div>
                )}
                <button
                  onClick={() => {
                    logout();
                    setOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded hover:bg-neutral-800"
                >
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* desktop actions */}
          <div className="hidden sm:flex items-center gap-3">
            <button
              onClick={newNote}
              title="New note"
              className="px-3 py-1 rounded bg-white text-black font-medium hover:opacity-90"
            >
              New
            </button>

            {session?.user?.email && (
              <span
                className="hidden md:inline-block text-sm text-neutral-200 max-w-[220px] truncate"
                title={session.user.email}
              >
                {session.user.email}
              </span>
            )}

            <button
              onClick={logout}
              className="px-3 py-1 rounded border border-white/10 bg-white/5 text-neutral-100 hover:bg-white/10"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
