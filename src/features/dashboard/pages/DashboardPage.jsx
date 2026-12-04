import { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Users,
  Package,
  ShoppingCart,
  DollarSign,
  RefreshCw,
  TrendingUp,
  Activity,
} from "lucide-react";

import { fetchUser } from "../../../api/users.api";
import { fetchProducts } from "../../../api/product.api";
import { fetchOrders } from "../../../api/order.api";

const cards = [
  { key: "users", label: "Total Customers", icon: Users },
  { key: "products", label: "Total Products", icon: Package },
  { key: "orders", label: "Total Orders", icon: ShoppingCart },
  { key: "revenue", label: "Total Revenue", icon: DollarSign },
];

function getList(response) {
  const data = response?.data;

  if (Array.isArray(data)) return data;

  const candidates = [
    data?.users,
    data?.products,
    data?.orders,
    data?.data,
    data?.results,
  ];

  return candidates.find(Array.isArray) || [];
}

function getOrderStatusData(orders) {
  const counts = {};

  orders.forEach((order) => {
    const status = String(order.status || "Unknown");
    counts[status] = (counts[status] || 0) + 1;
  });

  return Object.entries(counts).map(([status, total]) => ({
    status,
    total,
  }));
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    users: "—",
    products: "—",
    orders: "—",
    revenue: "—",
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [statusData, setStatusData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      fetchUser(),
      fetchProducts(),
      fetchOrders(),
    ]);

    const users =
      results[0].status === "fulfilled"
        ? getList(results[0].value)
        : null;

    const products =
      results[1].status === "fulfilled"
        ? getList(results[1].value)
        : null;

    const orders =
      results[2].status === "fulfilled"
        ? getList(results[2].value)
        : null;

    setStats({
      users: users ? users.length : "—",
      products: products ? products.length : "—",
      orders: orders ? orders.length : "—",
      revenue: "—",
    });

    if (orders) {
      setRecentOrders(orders.slice(0, 5));
      setStatusData(getOrderStatusData(orders));
    } else {
      setRecentOrders([]);
      setStatusData([]);
    }

    if (results.every((item) => item.status === "rejected")) {
      setError("Unable to load dashboard data. Check API authentication.");
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <section className="space-y-7">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-muted">
            Monitor your store performance and activity.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ key, label, icon: Icon }) => (
          <div
            key={key}
            className="rounded-2xl border border-line bg-surface p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted">
                {label}
              </span>

              <span className="rounded-xl bg-cyan-50 p-3 text-brand">
                <Icon size={21} />
              </span>
            </div>

            <p className="mt-5 text-3xl font-bold text-ink">
              {loading ? "..." : stats[key]}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-2">

        {/* Orders Chart */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-xl bg-cyan-50 p-3 text-brand">
              <Activity size={21} />
            </span>

            <div>
              <h2 className="font-bold text-ink">
                Orders by Status
              </h2>
              <p className="text-sm text-muted">
                Distribution of available orders
              </p>
            </div>
          </div>

          {loading ? (
            <p className="py-16 text-center text-sm text-muted">
              Loading chart...
            </p>
          ) : statusData.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">
              Order data is unavailable. Authentication may be required.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={statusData}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="status"
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar
                  dataKey="total"
                  name="Orders"
                  fill="#0d9488"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Sales Overview */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-xl bg-cyan-50 p-3 text-brand">
              <TrendingUp size={21} />
            </span>

            <div>
              <h2 className="font-bold text-ink">
                Sales Overview
              </h2>
              <p className="text-sm text-muted">
                Revenue and sales performance
              </p>
            </div>
          </div>

          <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl bg-page p-6 text-center">
            <TrendingUp size={38} className="mb-3 text-muted" />
            <p className="font-semibold text-ink">
              Sales analytics unavailable
            </p>
            <p className="mt-2 max-w-xs text-sm text-muted">
              Sales history and revenue data will appear here
              once the backend provides the required data.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
          <div>
            <h2 className="font-bold text-ink">
              Recent Orders
            </h2>
            <p className="mt-1 text-sm text-muted">
              Latest orders from your store
            </p>
          </div>

          <ShoppingCart size={21} className="text-muted" />
        </div>

        {loading ? (
          <p className="p-6 text-sm text-muted">
            Loading orders...
          </p>
        ) : recentOrders.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            No order data available.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-page text-muted">
                <tr>
                  <th className="p-4">Order ID</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Total</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order, index) => (
                  <tr
                    key={order._id || order.id || index}
                    className="border-t border-line transition hover:bg-page"
                  >
                    <td className="p-4 font-medium text-ink">
                      {order._id || order.id || "—"}
                    </td>

                    <td className="p-4 text-muted">
                      {order.user?.name ||
                        order.customer?.name ||
                        "—"}
                    </td>

                    <td className="p-4 text-muted">
                      {order.status || "—"}
                    </td>

                    <td className="p-4 font-medium text-ink">
                      {order.total ?? order.totalPrice ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
