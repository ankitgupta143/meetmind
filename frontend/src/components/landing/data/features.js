import { BarChart3, FileDown, MessageSquareText, Plug, ScrollText, ListChecks } from "lucide-react";

export const features = [
  { title: "Meeting recap", description: "Edit the draft summary, decisions and action items before sharing.", icon: ListChecks },
  { title: "Searchable transcript", description: "Find a phrase and see who said it and when.", icon: ScrollText },
  { title: "Meeting chat", description: "Ask a question about the discussion and check the source excerpt.", icon: MessageSquareText },
  { title: "Analytics", description: "Review participation, topics and outcomes across meetings.", icon: BarChart3 },
  { title: "Export", description: "Download the recap or copy the checklist for your team.", icon: FileDown },
  { title: "Slack integration", description: "Post the reviewed recap to a connected channel.", icon: Plug },
];
