import { BarChart3, FileText, Mail } from "lucide-react";
import { templates } from "../data/workspaceData";
import TemplateCard from "../cards/TemplateCard";

const icons = { mail: Mail, file: FileText, chart: BarChart3 };

export default function Templates() {
  return (
    <section>
      <div className="mb-4">
        <p className="text-sm text-muted-foreground">
          Start a follow-up email or report from your meetings.
        </p>
      </div>
      <div className="grid gap-3.5 lg:grid-cols-3">
        {templates.map((template) => (
          <TemplateCard
            key={template.title}
            template={template}
            Icon={icons[template.icon] || FileText}
          />
        ))}
      </div>
    </section>
  );
}
