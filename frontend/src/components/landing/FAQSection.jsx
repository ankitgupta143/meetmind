import { faq } from "./data/faq";

export default function FAQSection() {
  return (
    <section className="split" id="faq">
      <h2>Common questions</h2>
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
