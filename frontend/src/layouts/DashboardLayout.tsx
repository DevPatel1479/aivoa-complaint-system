import { Outlet } from "react-router-dom";

import Navbar from "../components/layout/Navbar";

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-background">

      <Navbar />

      <main className="container-page py-8">

        <Outlet />

      </main>

    </div>
  );
}