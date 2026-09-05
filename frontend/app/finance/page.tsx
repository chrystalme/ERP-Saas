import { redirect } from "next/navigation";

export default function FinanceIndex({
  searchParams,
}: {
  searchParams?: { tab?: string };
}) {
  const tab = searchParams?.tab;
  if (tab === "journal-entries") {
    redirect("/finance/journal-entries");
  } else if (tab === "expense-claims") {
    redirect("/finance/expense-claims");
  }
  redirect("/finance/accounts");
}