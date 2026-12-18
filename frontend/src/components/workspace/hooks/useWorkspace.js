"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "sonner";
import {
  getWorkspaceOverviewApi,
  toggleMeetingFavoriteApi,
  toggleMeetingPinApi,
  toggleWorkspaceActionItemApi,
} from "../services/workspaceService";

export default function useWorkspace() {
  const [data, setData] = useState({
    stats: {
      totalMeetings: 0,
      favoriteMeetings: 0,
      pinnedMeetings: 0,
      savedConversations: 0,
      pendingActionItems: 0,
      totalHoursRecorded: "0 hr",
    },
    collections: {
      favoriteMeetings: [],
      pinnedMeetings: [],
      savedConversations: [],
      actionItems: [],
    },
    recentActivity: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const isMountedRef = useRef(true);

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const overview = await getWorkspaceOverviewApi();
      if (isMountedRef.current && overview) {
        setData(overview);
      }
    } catch (err) {
      if (isMountedRef.current) {
        console.error("Failed to load workspace overview:", err);
        setError(
          err.response?.data?.message ||
            "Unable to load workspace data. Please try again."
        );
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    let ignore = false;

    async function load() {
      try {
        const overview = await getWorkspaceOverviewApi();
        if (!ignore && overview) {
          setData(overview);
        }
      } catch (err) {
        if (!ignore) {
          console.error("Failed to load workspace overview:", err);
          setError(
            err.response?.data?.message ||
              "Unable to load workspace data. Please try again."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      ignore = true;
      isMountedRef.current = false;
    };
  }, []);

  // Use the server result to update every occurrence of a meeting together.
  const inFlight = useRef(new Set());
  const changeMeeting = useCallback(async (meetingId, request) => {
    if (inFlight.current.has(meetingId)) return;
    inFlight.current.add(meetingId);
    try {
      const result = await request(meetingId);
      setData(prev => {
        const collections = { ...prev.collections };
        const item = ["recentMeetings", "favoriteMeetings", "pinnedMeetings"]
          .flatMap(key => collections[key] || []).find(row => row.id === meetingId);
        if (!item) return prev;
        const updated = { ...item, ...result };
        collections.recentMeetings = (collections.recentMeetings || []).map(row =>
          row.id === meetingId ? updated : row);
        for (const [key, enabled] of [["favoriteMeetings", updated.isFavorite], ["pinnedMeetings", updated.isPinned]]) {
          const rest = collections[key].filter(row => row.id !== meetingId);
          collections[key] = enabled ? [updated, ...rest] : rest;
        }
        return {
          ...prev, collections,
          stats: { ...prev.stats, favoriteMeetings: collections.favoriteMeetings.length,
            pinnedMeetings: collections.pinnedMeetings.length },
        };
      });
    } catch {
      toast.error("Could not update this meeting. Try again.");
    } finally {
      inFlight.current.delete(meetingId);
    }
  }, []);

  const toggleFavorite = id => changeMeeting(id, toggleMeetingFavoriteApi);
  const togglePin = id => changeMeeting(id, toggleMeetingPinApi);

  // Optimistic Toggle Action Item with Toast feedback
  const toggleActionItem = useCallback(
    async (meetingId, itemIdentifier, currentStatus) => {
      const nextStatus = currentStatus === "completed" ? "pending" : "completed";
      let previousData;

      setData((prev) => {
        previousData = prev;
        const items = prev.collections?.actionItems || [];
        const isNowCompleted = nextStatus === "completed";

        return {
          ...prev,
          stats: {
            ...prev.stats,
            pendingActionItems: Math.max(
              0,
              prev.stats.pendingActionItems + (isNowCompleted ? -1 : 1)
            ),
          },
          collections: {
            ...prev.collections,
            actionItems: items.map((item) => {
              const currentId = item.itemId ?? item.itemIndex;
              return item.meetingId === meetingId && String(currentId) === String(itemIdentifier)
                ? { ...item, status: nextStatus }
                : item;
            }),
          },
        };
      });

      if (nextStatus === "completed") {
        toast.success("Task completed");
      } else {
        toast.info("Task reopened");
      }

      try {
        await toggleWorkspaceActionItemApi(meetingId, itemIdentifier, nextStatus);
      } catch (err) {
        console.error("Failed to update action item status:", err);
        toast.error("Failed to update task status");
        // Revert on error
        if (previousData) setData(previousData);
      }
    },
    []
  );

  return {
    data,
    loading,
    error,
    refetch: fetchOverview,
    toggleFavorite,
    togglePin,
    toggleActionItem,
  };
}
