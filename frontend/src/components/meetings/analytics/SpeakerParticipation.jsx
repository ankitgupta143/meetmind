import { useState } from "react";
import { Pencil } from "lucide-react";
import SpeakerRenameModal from "../modals/SpeakerRenameModal";
import { talkTime } from "./OverviewCards";

export default function SpeakerParticipation({ analytics, meetingId, participants = [], onSpeakerUpdated }) {
  const [dialog, setDialog] = useState(null);
  const speakers = [...(analytics?.speakerStats ?? [])].sort((a, b) => b.percentage - a.percentage);
  return (
    <section>
      <div className="report-header">
        <h3>Speaking time by person</h3>
        {meetingId && speakers.length > 0 && (
          <button type="button" onClick={() => setDialog({ speaker: null })}>Rename speakers</button>
        )}
      </div>
      {!speakers.length && <p>No speaker breakdown is available for this recording.</p>}
      {speakers.map(({ speaker, percentage, talkTimeSeconds }, index) => (
        <div key={speaker + index} className="speaker-row">
          <div className="speaker-name">
            {speaker}
            {meetingId && (
              <button type="button" aria-label={"Rename " + speaker} onClick={() => setDialog({ speaker })}>
                <Pencil size={15} />
              </button>
            )}
          </div>
          <div className="share-track" aria-hidden="true">
            <div style={{ width: Math.max(0, Math.min(100, percentage || 0)) + "%" }} />
          </div>
          <span>{talkTime(talkTimeSeconds)}</span>
          <strong>{percentage == null ? "—" : percentage + "%"}</strong>
        </div>
      ))}
      {dialog && (
        <SpeakerRenameModal isOpen onClose={() => setDialog(null)} meetingId={meetingId}
          speakers={speakers.map(item => item.speaker)} initialSpeaker={dialog.speaker}
          participants={participants} onSuccess={onSpeakerUpdated} />
      )}
    </section>
  );
}
