"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import AppLayout from "@/components/layout/AppLayout";
import MeetingsHeader from "@/components/meetings/MeetingsHeader";
import MeetingsList from "@/components/meetings/MeetingsList";
import MeetingsToolbar from "@/components/meetings/MeetingsToolbar";
import { Button } from "@/components/ui/Button";

import api from "@/lib/api";
import { useUploadModal } from "@/context/UploadModalContext";
import { useAuth } from "@/context/AuthContext";
import { mapMeetingToCard } from "@/utils/meeting";

export default function MeetingsPage() {
  const { loading: authLoading, isAuthenticated } = useAuth();

  const { uploadVersion } = useUploadModal();
  const [meetings, setMeetings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [listVersion, setListVersion] = useState(0);
  const resultsRef = useRef(null);

  // Filter & Search states
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);

  // Debounce search input
  useEffect(() => {
    const query = search.trim();
    if (query === debouncedSearch) return;

    const timer = setTimeout(() => {
      setLoading(true);
      setDebouncedSearch(query);
      setPage(1);
    }, 260);

    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  // Fetch meetings on mount & when filter dependencies change
  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      return;
    }

    let ignore = false;

    async function load() {
      try {
        const response = await api.get("/meetings", {
          params: {
            page,
            limit: 10,
            search: debouncedSearch,
            status,
            sortBy,
            sortOrder,
          },
        });

        if (!ignore) {
          const data = response.data?.data;
          if (data?.pagination && page > data.pagination.totalPages) {
            setPage(data.pagination.totalPages);
            return;
          }
          setMeetings((data?.meetings ?? []).map(mapMeetingToCard));
          setPagination(data?.pagination ?? null);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          console.error("Failed to fetch meetings:", err);
          setError(
            err.response?.data?.message ||
              "Failed to load meetings."
          );
        }
      }
      if (!ignore) setLoading(false);
    }

    load();

    return () => {
      ignore = true;
    };
  }, [authLoading, isAuthenticated, page, debouncedSearch, status, sortBy, sortOrder, uploadVersion, listVersion]);

  const handleStatusChange = (newStatus) => {
    if (newStatus === status) return;
    setStatus(newStatus);
    setPage(1);
    setLoading(true);
  };

  const handleSortChange = (newSortBy, newSortOrder) => {
    if (newSortBy === sortBy && newSortOrder === sortOrder) return;
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    setPage(1);
    setLoading(true);
  };

  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatus("all");
    setSortBy("date");
    setSortOrder("desc");
    setPage(1);
    setLoading(true);
  };

  const handleMeetingUpdated = (updatedMeeting) => {
    if (!updatedMeeting) return;
    const cardData = mapMeetingToCard(updatedMeeting);
    setMeetings((prev) =>
      prev.map((m) =>
        m.id === cardData.id || m._id === cardData.id
          ? { ...m, ...cardData }
          : m
      )
    );
  };

  const handleMeetingDeleted = (deletedId) => {
    if (!deletedId) return;
    setLoading(true);
    setListVersion((version) => version + 1);
  };

  const handlePageChange = (nextPage) => {
    if (loading || nextPage < 1 || nextPage > pagination.totalPages) return;
    setLoading(true);
    setPage(nextPage);
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ block: "start" });
  };

  const isFiltered = Boolean(debouncedSearch || status !== "all");

  return (
    <AppLayout>
      <div className="space-y-8">
        <MeetingsHeader />

        <MeetingsToolbar
          search={search}
          onSearchChange={setSearch}
          status={status}
          onStatusChange={handleStatusChange}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSortChange={handleSortChange}
        />

        <section ref={resultsRef} tabIndex={-1} aria-label="Meeting results" className="space-y-4">
          <MeetingsList
            meetings={meetings}
            loading={loading}
            error={error}
            isFiltered={isFiltered}
            onClearFilters={handleClearFilters}
            onMeetingUpdated={handleMeetingUpdated}
            onMeetingDeleted={handleMeetingDeleted}
          />

          {!loading && !error && pagination?.totalPages > 1 && (
            <nav aria-label="Meetings pagination" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 sm:px-4">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} meetings
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  disabled={!pagination.hasPreviousPage}
                  onClick={() => handlePageChange(pagination.page - 1)}
                >
                  <ChevronLeft aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  disabled={!pagination.hasNextPage}
                  onClick={() => handlePageChange(pagination.page + 1)}
                >
                  Next
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            </nav>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
