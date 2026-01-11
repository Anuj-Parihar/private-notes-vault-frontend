import { useEffect, useState } from "react";
import ToastContainer from "../components/ToastContainer";
import { ToastContext } from "./toastContextDef";

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const timers = toasts.map((t) =>
      setTimeout(() => setToasts((s) => s.filter((x) => x.id !== t.id)), t.timeout || 3000)
    );
    return () => timers.forEach((t) => clearTimeout(t));
  }, [toasts]);

  const addToast = (message, type = "info", timeout = 3000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setToasts((s) => [...s, { id, message, type, timeout }]);
    return id;
  };

  const removeToast = (id) => setToasts((s) => s.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </ToastContext.Provider>
  );
};

