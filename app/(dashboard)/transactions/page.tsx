import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data/categories";
import { getTransactions } from "@/lib/data/transactions";
import { TransactionsClient } from "@/components/transactions/TransactionsClient";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants/options";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [categories, { rows, count }] = await Promise.all([
    getCategories(),
    getTransactions({ page: 0, pageSize: DEFAULT_PAGE_SIZE }),
  ]);

  return (
    <TransactionsClient
      userId={user.id}
      categories={categories}
      initialRows={rows}
      initialCount={count}
    />
  );
}
