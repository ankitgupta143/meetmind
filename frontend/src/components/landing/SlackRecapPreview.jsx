import Image from "next/image";
import { ArrowRight, AudioLines, CheckCheck, Hash } from "lucide-react";
import MeetingDemo from "./MeetingDemo";

export default function SlackRecapPreview() {
  return (
    <section className="split story slack-story">
      <Image className="story-art" src="/meeting-tour/share.webp" alt="" width={621} height={621} unoptimized />
      <div>
        <h2>Share the recap in Slack</h2>
        <p>Review the decisions and deadlines, then post them to your team’s connected channel.</p>
        <MeetingDemo label="Slack preview">
          <h3><Hash size={20} /> product-launch</h3>
          <div className="post">
            <AudioLines size={36} />
            <div>
              <strong>MeetMind</strong>
              <p>Product launch sync</p>
              <p>We’ll invite 20 existing customers to the first beta.</p>
              <p><strong>Jordan Lee</strong> · Send the revised launch plan <mark>by Friday</mark></p>
            </div>
          </div>
          <div className="sent"><CheckCheck size={16} /> Recap shared</div>
        </MeetingDemo>
        <a className="workflow-link" href="#how-it-works">See the workflow <ArrowRight size={16} /></a>
      </div>
    </section>
  );
}
