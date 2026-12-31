import { faq } from "./data/faq";

export default function FAQSection() {
  return (
    <section className="split" id="faq">
      <div>
        <h2>Common questions</h2>
        <p>Everything you need to know about uploading recordings, reviewing transcripts, and sharing recaps.</p>
      </div>
      <div>
        {faq.map(({ question, answer }, index) => (
          <details key={question} name="meeting-faq" open={index === 0}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
