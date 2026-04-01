import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import AddBook from "./pages/AddBook";
import BookList from "./pages/BookList";
import IssueBook from "./pages/IssueBook";
import ReturnBook from "./pages/ReturnBook";
import UserDashboard from "./pages/Userdashboard";
import Layout from "./components/Layout";
import { DashboardSidebarProvider } from "./context/DashboardSidebarContext";

function PrivateRoute({ children, role }) {
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");
  if (!token) return <Navigate to="/" />;
  if (role && userRole !== role) return <Navigate to="/" />;
  return children;
}

function App() {
  return (
    <DashboardSidebarProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes — no sidebar */}
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Admin routes — wrapped in shared Layout (header + sidebar) */}
          <Route
            path="/dashboard"
            element={
              <PrivateRoute role="admin">
                <Layout>
                  <Dashboard />
                </Layout>
              </PrivateRoute>
            }
          />
          <Route
            path="/book-list"
            element={
              <PrivateRoute role="admin">
                <Layout>
                  <BookList />
                </Layout>
              </PrivateRoute>
            }
          />
          <Route
            path="/add-book"
            element={
              <PrivateRoute role="admin">
                <Layout>
                  <AddBook />
                </Layout>
              </PrivateRoute>
            }
          />
          <Route
            path="/issue-book"
            element={
              <PrivateRoute role="admin">
                <Layout>
                  <IssueBook />
                </Layout>
              </PrivateRoute>
            }
          />
          <Route
            path="/return-book"
            element={
              <PrivateRoute role="admin">
                <Layout>
                  <ReturnBook />
                </Layout>
              </PrivateRoute>
            }
          />

          {/* User route — its own header, no admin sidebar */}
          <Route
            path="/user-dashboard"
            element={
              <PrivateRoute role="user">
                <UserDashboard />
              </PrivateRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </DashboardSidebarProvider>
  );
}

export default App;