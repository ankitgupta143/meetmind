// Add a setup route before marking an integration available.
export const integrationCatalog = [
  { id: "slack", name: "Slack", category: "Messaging", available: true,
    description: "Share reviewed recaps, decisions and action items in a channel." },
  { id: "google-meet", name: "Google Meet", category: "Meetings", available: false,
    description: "Import recordings from Google Meet." },
  { id: "zoom", name: "Zoom", category: "Meetings", available: false,
    description: "Bring Zoom cloud recordings into MeetMind." },
  { id: "teams", name: "Microsoft Teams", category: "Meetings", available: false,
    description: "Import recordings from Teams meetings." },
  { id: "notion", name: "Notion", category: "Notes", available: false,
    description: "Export reviewed meeting notes to a Notion page." },
  { id: "google-calendar", name: "Google Calendar", category: "Calendar", available: false,
    description: "Bring calendar events into your meeting workflow." },
];
