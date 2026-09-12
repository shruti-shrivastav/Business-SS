import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import AdminLayout from "./components/admin/AdminLayout";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import AdminLogin from "./pages/admin/Login";
import AdminProjects from "./pages/admin/Projects";
import AdminAddProject from "./pages/admin/AddProject";
import AdminEditProject from "./pages/admin/EditProject";
import AdminEnquiries from "./pages/admin/Enquiries";

/** Old /contact links land on the Home contact section. */
function ContactRedirect() {
  return <Navigate to="/" replace state={{ scrollTo: "contact" }} />;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
        <Route path="/contact" element={<ContactRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>

      {/* Admin */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route element={<AdminLayout />}>
        <Route path="/admin/projects" element={<AdminProjects />} />
        <Route path="/admin/projects/new" element={<AdminAddProject />} />
        <Route path="/admin/projects/:id/edit" element={<AdminEditProject />} />
        <Route path="/admin/enquiries" element={<AdminEnquiries />} />
      </Route>
    </Routes>
  );
}
