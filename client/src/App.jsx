import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Login from "./pages/Login";
import EntriesList from "./pages/EntriesList";
import WriteEntry from "./pages/WriteEntry";
import SingleEntry from "./pages/SingleEntry";
import Calendar from "./pages/Calendar";
import Search from "./pages/Search";
import Atlas from "./pages/Atlas";
import SharePage from "./pages/SharePage";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/entries"
          element={
            <ProtectedRoute>
              <EntriesList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entries/new"
          element={
            <ProtectedRoute>
              <WriteEntry />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entries/:id"
          element={
            <ProtectedRoute>
              <SingleEntry />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entries/:id/edit"
          element={
            <ProtectedRoute>
              <WriteEntry />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <Calendar />
            </ProtectedRoute>
          }
        />
        <Route
          path="/search"
          element={
            <ProtectedRoute>
              <Search />
            </ProtectedRoute>
          }
        />
        <Route
          path="/atlas"
          element={
            <ProtectedRoute>
              <Atlas />
            </ProtectedRoute>
          }
        />
        <Route path="/share/:token" element={<SharePage />} />
      </Routes>
    </AuthProvider>
  );
}
