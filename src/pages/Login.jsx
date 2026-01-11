import { supabase } from "../supabase";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import useAuth from "../context/useAuth";
import useToast from "../context/useToast";
import Loader from "../components/Loader";

export default function Login() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);

  // Redirect away from login when already authenticated (e.g. after OAuth redirect)
  useEffect(() => {
    if (session) navigate("/");
  }, [session, navigate]);

  // Explicit redirect ensures the OAuth flow returns to our app in dev and prod
  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/" },
      });
    } catch (err) {
      addToast(err.message || "Google sign-in failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { email, password } = e.target.elements;

    // Try signing in first
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.value,
      password: password.value,
    });

    setLoading(false);

    if (error) {
      const msg = error.message || "";

      // If the user doesn't exist or credentials are invalid, try creating an account
      if (
        /user not found|invalid login|wrong password|invalid credentials|not found/i.test(
          msg
        )
      ) {
        // Try server-side signup first (creates confirmed user when service role available)
        try {
          const API = import.meta.env.VITE_API_URL || "";
          const url = API ? `${API}/api/auth/signup` : "/api/auth/signup";
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: email.value,
              password: password.value,
            }),
          });

          if (res.status === 501) {
            // Server does not support admin create — fall back to client signUp
            setLoading(true);
            const { data: suData, error: suErr } = await supabase.auth.signUp({
              email: email.value,
              password: password.value,
            });
            setLoading(false);

            if (suErr) {
              addToast(suErr.message || "Failed to create account", "error");
              return;
            }

            // Attempt to sign in immediately after sign up (some setups return a session, others require email confirm)
            setLoading(true);
            const { data: afterData, error: afterErr } =
              await supabase.auth.signInWithPassword({
                email: email.value,
                password: password.value,
              });
            setLoading(false);

            if (!afterErr) {
              addToast("Account created — you are signed in", "success");
              navigate("/");
              return;
            }

            // If sign in still didn't work, ask user to check their email
            addToast(
              "Account created. Check your email to confirm your account if required.",
              "success"
            );
            return;
          }

          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            addToast(err.message || "Signup failed", "error");
            return;
          }

          // Server created user successfully — try to sign in now
          setLoading(true);
          const { data: s2, error: s2err } =
            await supabase.auth.signInWithPassword({
              email: email.value,
              password: password.value,
            });
          setLoading(false);

          if (s2err) {
            addToast(s2err.message || "Sign in after create failed", "error");
            return;
          }

          // If sign-in succeeded or signed-in event occurs later, navigate
          addToast("Account created — you are signed in", "success");
          navigate("/");
          return;
        } catch (e) {
          // Fall back to client-side signup
          setLoading(true);
          const { data: suData, error: suErr } = await supabase.auth.signUp({
            email: email.value,
            password: password.value,
          });
          setLoading(false);

          if (suErr) {
            addToast(suErr.message || "Failed to create account", "error");
            return;
          }

          if (suData?.session) {
            addToast("Account created — you are signed in", "success");
            navigate("/");
            return;
          }

          addToast(
            "Account created. Check your email to confirm your account if required.",
            "success"
          );
          return;
        }
      }

      addToast(msg || "Login failed", "error");
      return;
    }

    // Wait for auth state change if no session returned immediately
    if (!data?.session) {
      await new Promise((resolve) => {
        const timeout = setTimeout(() => resolve(), 3000);
        const { data: listener } = supabase.auth.onAuthStateChange(
          (event, session) => {
            if (event === "SIGNED_IN" && session) {
              clearTimeout(timeout);
              listener.subscription?.unsubscribe?.();
              resolve();
            }
          }
        );
      });
    }

    // Ensure server-side profile exists and then navigate
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      const API = import.meta.env.VITE_API_URL || "";
      let serverOk = false;
      if (token) {
        // Try server-side ensure endpoint first (if available)
        try {
          const url = API ? `${API}/api/auth/ensure` : "/api/auth/ensure";
          const res = await fetch(url, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          });
          serverOk = res.ok;
        } catch (e) {
          // server might not be present; proceed to client-side upsert
          serverOk = false;
        }
      }

      // If server endpoint not available or failed, fall back to client-side upsert
      if (!serverOk) {
        try {
          const user = sessionData?.session?.user;
          if (user) {
            const shortId = user.id.replace(/-/g, "").slice(0, 8);
            await supabase.from("profiles").upsert({
              id: user.id,
              email: user.email || null,
              short_id: shortId,
            });
          }
        } catch (e) {
          // ignore non-fatal failure
          // eslint-disable-next-line no-console
          console.debug("client profile upsert failed:", e);
        }
      }
    } catch (err) {
      // non-fatal, just log and continue
      // eslint-disable-next-line no-console
      console.debug("ensure profile failed:", err);
    }

    addToast("Welcome back!", "success");
    navigate("/");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-900 px-4">
      <div className="bg-neutral-800 p-6 rounded-xl w-full max-w-md space-y-4 text-neutral-100 shadow-2xl">
        <h1 className="text-2xl font-bold text-center">Private Notes Vault</h1>
        <p className="text-sm text-neutral-400 text-center">
          Securely store private notes — your data stays with you
        </p>

        <form onSubmit={loginWithEmail} className="space-y-3">
          <label className="block text-sm text-neutral-300">
            Email
            <input
              aria-label="email"
              className="mt-1 w-full p-2 rounded bg-neutral-700 text-neutral-100 outline-none focus:ring-2 focus:ring-white/20"
              name="email"
              placeholder="you@example.com"
              type="email"
              required
            />
          </label>

          <label className="block text-sm text-neutral-300">
            Password
            <input
              aria-label="password"
              className="mt-1 w-full p-2 rounded bg-neutral-700 text-neutral-100 outline-none focus:ring-2 focus:ring-white/20"
              type="password"
              name="password"
              placeholder="Password"
              required
            />
          </label>

          <button
            disabled={loading}
            className="w-full bg-white text-black py-2 rounded font-medium shadow-sm hover:opacity-95 disabled:opacity-60"
            type="submit"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <Loader size={20} />
              </span>
            ) : (
              "Sign in / Create account"
            )}
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            onClick={loginWithGoogle}
            disabled={loading}
            className="w-full border py-3 rounded bg-neutral-700 hover:bg-neutral-600 flex items-center justify-center gap-2"
          >
            {loading ? "Processing..." : "Continue with Google"}
          </button>
        </div>

        <div className="text-sm text-neutral-400 text-center">
          <span>
            Enter your email and password to sign in. If you don't have an
            account, one will be created for you.
          </span>
        </div>
      </div>
    </div>
  );
}
