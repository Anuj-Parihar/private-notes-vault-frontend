import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import useAuth from "./context/useAuth";
import Login from "./pages/Login";
import Notes from "./pages/Notes";
import ViewNote from "./pages/ViewNote";
import Navbar from "./components/Navbar";

export default function App() {
  const { session } = useAuth();

  return (
    <BrowserRouter>
      {session && <Navbar />}
      <Routes>
        <Route
          path="/"
          element={session ? <Notes /> : <Navigate to="/login" />}
        />
        <Route
          path="/note/:id"
          element={session ? <ViewNote /> : <Navigate to="/login" />}
        />
        <Route
          path="/login"
          element={!session ? <Login /> : <Navigate to="/" />}
        />
      </Routes>
    </BrowserRouter>
  );
}
