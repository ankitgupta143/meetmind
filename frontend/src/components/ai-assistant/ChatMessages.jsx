"use client";

import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";

export default function ChatMessages({ messages, isLoading, onRegenerate }) {
  return (
    <div className="px-3 py-4 sm:px-8 sm:py-6">
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          onRegenerate={
            message.role === "assistant"
              ? () => onRegenerate?.(message.id)
              : undefined
          }
        />
      ))}
      {isLoading && <TypingIndicator />}
    </div>
  );
}
