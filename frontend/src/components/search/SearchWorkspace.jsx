"use client";

import { useState, useCallback, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import SearchHeader from "./SearchHeader";
import SearchInput from "./SearchInput";
import SearchFilters from "./SearchFilters";
import RecentSearches from "./RecentSearches";
import SearchResults from "./SearchResults";
import { useSearch } from "./hooks/useSearch";

function readHistory(key) {
  if (!key || typeof window === "undefined") return [];
  try {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(items) ? items.filter(item => typeof item === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

export default function SearchWorkspace({ initialQuery = "" }) {
  const { user } = useAuth();
  const owner = user?.id ?? user?._id;
  return <AccountSearch key={owner} owner={owner} initialQuery={initialQuery} />;
}

function AccountSearch({ owner, initialQuery }) {
  const key = owner && "meetmind_recent_searches:" + owner;
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState("all");
  const [recent, setRecent] = useState(() => readHistory(key));
  const [context, setContext] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/search/suggestions", { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setContext(data.data);
    }).catch(() => {
      if (!controller.signal.aborted) setContext({ error: true });
    });
    return () => controller.abort();
  }, [owner, retry]);

  const remember = useCallback(term => {
    if (term.length < 2) return;
    setRecent(previous => [term, ...previous.filter(item => {
      const old = item.toLowerCase();
      return old !== term.toLowerCase() && !term.toLowerCase().startsWith(old);
    })].slice(0, 6));
  }, []);

  useEffect(() => {
    if (!key) return;
    try {
      if (recent.length) localStorage.setItem(key, JSON.stringify(recent));
      else localStorage.removeItem(key);
    } catch {
      // Private browsing may restrict storage. In-memory history still works.
    }
  }, [key, recent]);

  const trimmed = query.trim();
  const { results, loading, error } = useSearch({ query: trimmed, filter, onSearchSuccess: remember });

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <SearchHeader />
      <SearchInput value={query} onChange={setQuery} />
      <SearchFilters active={filter} onChange={setFilter} />
      {trimmed ? (
        <SearchResults results={results} loading={loading} error={error} query={trimmed} />
      ) : (
        <RecentSearches searches={recent} filter={filter} context={context}
          onSelect={setQuery} onClear={() => setRecent([])}
          onRetry={() => { setContext(null); setRetry(retry + 1); }} />
      )}
    </div>
  );
}
