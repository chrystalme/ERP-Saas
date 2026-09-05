import { redirect } from "next/navigation";

export default function ProcurementIndex({
  searchParams,
}: {
  searchParams?: { tab?: string };
}) {
  const tab = searchParams?.tab;
  if (tab === "purchase-orders") {
    redirect("/procurement/purchase-orders");
  } else if (tab === "categories" || tab === "supplier-categories") {
    redirect("/procurement/categories");
  }
  redirect("/procurement/suppliers");
}