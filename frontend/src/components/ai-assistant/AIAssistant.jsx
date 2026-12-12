"use client";

import { useEffect, useRef } from "react";
import useAssistantChat from "./hooks/useAssistantChat";
import ChatHeader from "./ChatHeader";
import ChatInput from "./ChatInput";
import ChatMessages from "./ChatMessages";
import EmptyConversation from "./EmptyConversation";
import PromptSuggestions from "./PromptSuggestions";

export default function AIAssistant({ meetingId }) {
  const {
    messages,
    input,
    setInput,
    isLoading,
    sendMessage,
    clearConversation,
    regenerateResponse,
  } = useAssistantChat(meetingId);
  const composerRef = useRef(null);

  useEffect(() => {
    if (messages.length > 0) {
      composerRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [messages, isLoading]);

  return (
    <div className="flex min-w-0 flex-col overflow-clip rounded-2xl border border-border bg-card shadow-xs">
      <ChatHeader onNewChat={clearConversation} />

      {messages.length === 0 ? (
        <div className="px-4 py-4 sm:px-8">
          <EmptyConversation />
          <PromptSuggestions onSuggestionClick={sendMessage} />
        </div>
      ) : (
        <ChatMessages
          messages={messages}
          isLoading={isLoading}
          onRegenerate={regenerateResponse}
        />
      )}

      <div ref={composerRef}>
        <ChatInput
          value={input}
          onChange={setInput}
          onSubmit={() => sendMessage()}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
