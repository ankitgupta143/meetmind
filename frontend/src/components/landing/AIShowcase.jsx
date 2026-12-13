"use client";

import Image from "next/image";
import { useState } from "react";
import { AudioLines, ArrowRight } from "lucide-react";
import MeetingDemo from "./MeetingDemo";

const questions = [
  {
    ask: "Who agreed to send the revised launch plan?",
    answer: "Jordan Lee agreed to send it by Friday.",
    time: "04:28", speaker: "Jordan Lee",
    quote: "I’ll send the revised launch plan by Friday.",
  },
  {
    ask: "Who gets access to the beta first?",
    answer: "The team will invite 20 existing customers.",
    time: "03:12", speaker: "Maya Chen",
    quote: "Let’s invite 20 existing customers before we open the beta to everyone.",
  },
];

export default function AIShowcase() {
  const [index, setIndex] = useState(0);
  const question = questions[index];
  return (
    <section className="split story assistant-story">
      <Image className="story-art" src="/meeting-tour/source.webp" alt="" width={621} height={621} unoptimized />
      <div>
        <h2>Check the exact words</h2>
        <p>Ask a question and check the answer against the original conversation.</p>
        <MeetingDemo label="Meeting assistant" key={index}>
          <div className="question">{question.ask}</div>
          <p className="answer"><AudioLines size={20} />{question.answer}</p>
          <blockquote>
            <time>{question.time}</time> {question.speaker}
            <p>“{question.quote}”</p>
          </blockquote>
        </MeetingDemo>
        <button className="another" onClick={() => setIndex(1 - index)}>
          Try another question <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
