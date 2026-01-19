import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Login from "./pages/Login";
import Chat from "./pages/Chat";

function App() {
  const [isAuth, setIsAuth] = useState(null);

  useEffect(() => {
    setIsAuth(!!localStorage.getItem("token"));
  }, []);

  if (isAuth === null) return null;

  return (
    <Routes>
      <Route
        path="/"
        element={
          isAuth ? (
            <Navigate to="/chat" replace />
          ) : (
            <Login setIsAuth={setIsAuth} />
          )
        }
      />

      <Route
        path="/chat"
        element={
          isAuth ? (
            <Chat setIsAuth={setIsAuth} />  
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;