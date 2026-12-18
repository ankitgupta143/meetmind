import { notFound } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import SlackIntegrationPage from "@/components/integrations/SlackIntegrationPage";

export default async function IntegrationDetailRoute({ params }) {
  const { provider } = await params;
  if (provider !== "slack") notFound();
  return <AppLayout><SlackIntegrationPage /></AppLayout>;
}
