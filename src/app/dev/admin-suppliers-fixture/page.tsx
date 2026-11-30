import { notFound } from "next/navigation";
import { AdminSuppliersClient } from "@/app/admin/suppliers/AdminSuppliersClient";

/** Локальный превью /admin/suppliers без staff-сессии (только dev, фикстуры). */
export default function AdminSuppliersFixturePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return (
    <main
      data-theme="light"
      style={{
        boxSizing: "border-box",
        width: "100%",
        maxWidth: 1310,
        minWidth: 0,
        margin: "0 auto",
        padding: "16px",
        overflowX: "clip",
      }}
    >
      <AdminSuppliersClient />
    </main>
  );
}