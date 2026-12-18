export default function WorkspaceStats({ stats }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 border-y py-3 text-sm text-muted-foreground">
      <span className="font-semibold text-primary">{stats.pendingActionItems} open task{stats.pendingActionItems !== 1 && "s"}</span>
      <span>{stats.totalMeetings} meeting{stats.totalMeetings !== 1 && "s"}</span>
      <span>{stats.totalHoursRecorded} recorded</span>
      <span>{stats.savedConversations} chat{stats.savedConversations !== 1 && "s"}</span>
    </div>
  );
}
