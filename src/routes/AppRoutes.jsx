import { Navigate, Route, Routes } from "react-router-dom";
import DashboardLayout from "../app/DashboardLayout";
import Login from "../components/Login";
import { GuestRoute, ProtectedRoute } from "../features/auth/RouteGuards";
import DashboardPage from "../features/dashboard/pages/DashboardPage";
import ProductsList from "../features/products/pages/ProductsList";
import AddProductForm from "../features/products/components/AddProductForm";

const pages = [
  { path: "/dashboard", element: <DashboardPage /> },
  { path: "/products", element: <ProductsList /> },
  { path: "/products/add", element: <AddProductForm /> },
];

const placeholderRoutes = [
  { path: "/users", title: "Users" },
  { path: "/orders", title: "Orders" },
  { path: "/carts", title: "Carts" },
  { path: "/settings", title: "Settings" },
];

function PagePlaceholder({ title }) {
  return (
    <section className="grid min-h-[calc(100vh-178px)] place-items-center rounded-2xl border border-line bg-surface text-center">
      <div>
        <h2 className="text-2xl font-bold text-ink">{title}</h2>
      </div>
    </section>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          {pages.map(({ path, element }) => (
            <Route key={path} path={path} element={element} />
          ))}
          {placeholderRoutes.map(({ path, title }) => (
            <Route
              key={path}
              path={path}
              element={<PagePlaceholder title={title} />}
            />
          ))}
          <Route
            path="*"
            element={<PagePlaceholder title="Page not found" />}
          />
        </Route>
      </Route>
    </Routes>
  );
}
