import AppLayout from "@/components/layout/AppLayout";
import SearchWorkspace from "@/components/search";

export default async function SearchPage({ searchParams }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  return (
    <AppLayout>
      <SearchWorkspace key={query} initialQuery={query} />
    </AppLayout>
  );
}