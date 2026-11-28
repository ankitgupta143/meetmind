"use client";

import IntegrationCard from "./IntegrationCard";
import { StaggerGroup, StaggerItem, Reveal } from "@/components/motion/MotionPrimitives";

const IntegrationSection = ({ section, onOpen }) => (
  <Reveal mode="mount" as="section">
    <div className="mb-4">
      <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
        {section.name}
      </h2>
      {section.description && (
        <p className="mt-0.5 text-xs text-slate-400">{section.description}</p>
      )}
    </div>
    <StaggerGroup mode="mount" stagger={0.055} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {section.integrations.map((integration) => (
        <StaggerItem key={integration.id}>
          <IntegrationCard
            integration={integration}
            onOpen={onOpen}
          />
        </StaggerItem>
      ))}
    </StaggerGroup>
  </Reveal>
);

export default IntegrationSection;
