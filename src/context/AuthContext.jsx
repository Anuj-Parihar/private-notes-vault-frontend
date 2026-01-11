import { useEffect, useState } from "react";
import { supabase } from "../supabase";
import { AuthContext } from "./context";

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Regular session (if already signed in)
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });

    // Handle OAuth redirect callback (e.g., Google) if supported by the client SDK
    if (typeof supabase?.auth?.getSessionFromUrl === "function") {
      supabase.auth
        .getSessionFromUrl()
        .then(({ data, error }) => {
          if (!mounted) return;
          if (!error && data?.session) {
            setSession(data.session);
            setLoading(false);
          }
        })
        .catch((e) => {
          // non-fatal — SDK might not support it in some versions; log for debugging
          // eslint-disable-next-line no-console
          console.debug("getSessionFromUrl not available or failed", e);
        });
    } else {
      // SDK doesn't provide getSessionFromUrl; nothing to do — rely on onAuthStateChange/getSession
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      mounted = false;
      if (listener?.subscription) listener.subscription.unsubscribe?.();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
