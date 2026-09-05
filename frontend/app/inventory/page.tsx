import { redirect } from "next/navigation";

export default function InventoryIndex({
  searchParams,
}: {
  searchParams?: { tab?: string };
}) {
  const tab = searchParams?.tab;
  if (tab === "warehouses") {
    redirect("/inventory/warehouses");
  } else if (tab === "stock-levels") {
    redirect("/inventory/stock-levels");
  } else if (tab === "movements") {
    redirect("/inventory/movements");
  }
  redirect("/inventory/products");
}