import { redirect } from "next/navigation";

export default function HrIndex({
  searchParams,
}: {
  searchParams?: { tab?: string };
}) {
  const tab = searchParams?.tab;
  if (tab === "departments") {
    redirect("/hr/departments");
  } else if (tab === "leave-requests") {
    redirect("/hr/leave-requests");
  }
  redirect("/hr/employees");
}