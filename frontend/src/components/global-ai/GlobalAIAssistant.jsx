"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUp,
  Bot,
  ChevronDown,
  Clock3,
  Copy,
  Check,
  Menu,
  Plus,
  Sparkles,
  Square,
  User,
} from "lucide-react";
import TextareaAutosize from "react-textarea-autosize";
import { GLOBAL_ASSISTANT_PROMPTS } from "./data/assistantData";
import useGlobalAssistant from "./hooks/useGlobalAssistant";
import Sidebar from "./Sidebar";
import { Sheet, SheetContent, SheetTitle, useCloseSheetAt } from "@/components/ui/sheet";
import MarkdownRenderer from "@/components/ai-assistant/MarkdownRenderer";
import SourceCitations from "./SourceCitations";
import {
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
  FloatingElement,
  MOTION_EASE,
  SPRING_SNAPPY,
} from "@/components/motion/MotionPrimitives";

const SCOPE_OPTIONS = [
  { id: "all", label: "All workspace meetings" },
  { id: "7days", label: "Past 7 days" },
  { id: "30days", label: "Past 30 days" },
];

export default function GlobalAIAssistant() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useCloseSheetAt("(min-width: 80rem)", setSidebarOpen);
  const [scopeDropdownOpen, setScopeDropdownOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const bottomRef = useRef(null);

  const {
    activeChatId,
    chatGroups,
    createConversation,
    deleteConversation,
    renameConversation,
    stopGeneration,
    input,
    isLoading,
    isInitialLoading,
    historyError,
    retryFetchHistory,
    messages,
    responsePhase,
    sendMessage,
    setActiveChatId,
    setInput,
    scopeFilter,
    setScopeFilter,
  } = useGlobalAssistant();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [isLoading, messages]);

  useEffect(() => {
    try {
      const prefill = sessionStorage.getItem("meetmind_prefill_prompt");
      if (prefill) {
        sessionStorage.removeItem("meetmind_prefill_prompt");
        sessionStorage.removeItem("meetmind_force_new_chat");
        setInput(prefill);
        setActiveChatId(null);
        try {
          localStorage.removeItem("meetmind_active_chat_id");
        } catch (_) {}
      }
    } catch (_) {}
  }, [setInput, setActiveChatId]);

  const startChat = () => {
    createConversation();
    setSidebarOpen(false);
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const activeScopeLabel =
    SCOPE_OPTIONS.find((opt) => opt.id === scopeFilter)?.label ||
    "All workspace meetings";

  const history = (
    <Sidebar
      activeChatId={activeChatId}
      chatGroups={chatGroups}
      onClose={() => setSidebarOpen(false)}
      onNewChat={startChat}
      onSelect={(id) => {
        setActiveChatId(id);
        setSidebarOpen(false);
      }}
      onDelete={deleteConversation}
      onRename={renameConversation}
      isLoading={isInitialLoading}
      error={historyError}
      onRetry={retryFetchHistory}
    />
  );

  return (
    <div className="relative h-[max(18rem,calc(100dvh-6.5rem))] min-w-0 overflow-hidden rounded-2xl lg:h-[calc(100dvh-176px)] lg:min-h-[min(32rem,65dvh)] lg:rounded-[2.5rem] border border-white/[0.08] bg-slate-950/60 shadow-2xl backdrop-blur-2xl">
      <div className="flex h-full min-h-0">
        <div className="hidden xl:flex">{history}</div>
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent side="left" showCloseButton={false} className="safe-drawer gap-0 bg-slate-950 data-[side=left]:w-[min(18rem,calc(100%-2rem))] xl:hidden">
            <SheetTitle className="sr-only">Chat history</SheetTitle>
            {history}
          </SheetContent>
        </Sheet>
        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-1 border-b border-white/[0.08] px-2 py-2 sm:px-7 sm:py-4">
            <div className="flex min-w-0 items-center gap-1 sm:gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                aria-label="Open chat history"
                aria-expanded={sidebarOpen}
                className="flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white xl:hidden"
              >
                <Menu size={18} />
              </button>
              <div>
                <h1 className="text-sm font-bold text-white sm:text-base flex items-center gap-2">
                  Global AI Intelligence
                  <Sparkles size={14} className="text-cyan-400" />
                </h1>
                <p className="hidden text-xs text-slate-400 sm:block">
                  Search &amp; synthesize across up to 30 recent meetings in your active scope
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select aria-label="Meeting date scope" className="min-h-11 w-24 rounded-lg border border-white/10 bg-slate-900 px-1 text-slate-200 sm:hidden"
                value={scopeFilter} onChange={(event) => setScopeFilter(event.target.value)}>
                {SCOPE_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.id === "all" ? "All dates" : option.label.replace("Past ", "")}</option>)}
              </select>
              {/* Interactive Scope Filter */}
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setScopeDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-slate-300 transition cursor-pointer"
                >
                  <Clock3 size={13} className="text-indigo-400" />
                  <span>{activeScopeLabel}</span>
                  <ChevronDown size={13} />
                </button>

                <AnimatePresence>
                  {scopeDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: MOTION_EASE }}
                      className="absolute right-0 mt-1.5 w-48 origin-top-right rounded-xl border border-white/[0.08] bg-slate-900/95 p-1 shadow-xl backdrop-blur-xl z-30 space-y-0.5"
                    >
                      {SCOPE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setScopeFilter(opt.id);
                            setScopeDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer ${
                            scopeFilter === opt.id
                              ? "bg-primary text-primary-foreground font-medium"
                              : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {scopeFilter === opt.id && <Check size={12} />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={startChat}
                className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white transition"
                title="Start new conversation"
              >
                <Plus size={18} />
              </button>
            </div>
          </header>

          {messages.length === 0 ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-3 py-4 sm:px-10">
              <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center">
                <FloatingElement amplitude={4} duration={4.5} className="w-fit">
                  <motion.div
                    initial={{ scale: 0.75, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRING_SNAPPY}
                    className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-600 text-white shadow-xl shadow-indigo-600/30"
                  >
                    <Bot size={28} />
                  </motion.div>
                </FloatingElement>
                <motion.h2
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: MOTION_EASE }}
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
                >
                  Your entire meeting memory, connected.
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.06, ease: MOTION_EASE }}
                  className="mt-2 max-w-xl text-xs sm:text-sm leading-relaxed text-slate-400"
                >
                  Ask MeetMind to connect the dots across conversations,
                  decisions, speaker sentiment, and cross-team commitments.
                </motion.p>
                <StaggerGroup mode="mount" delay={0.1} stagger={0.055} className="mt-8 grid gap-3 sm:grid-cols-2">
                  {GLOBAL_ASSISTANT_PROMPTS.map(
                    ({ icon: Icon, title, subtitle }) => (
                      <StaggerItem key={title}>
                        <SpotlightCard
                          as="button"
                          onClick={() => sendMessage(title)}
                          className="group w-full h-full rounded-2xl border border-white/[0.08] bg-slate-900/40 p-4 text-left transition-colors duration-200 hover:border-indigo-500/40 hover:bg-slate-900/80 cursor-pointer shadow-sm"
                        >
                          <div className="relative z-10 flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                              <Icon size={16} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-200 group-hover:text-white">
                                {title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {subtitle}
                              </p>
                            </div>
                          </div>
                        </SpotlightCard>
                      </StaggerItem>
                    )
                  )}
                </StaggerGroup>
              </div>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-10">
              <div className="mx-auto max-w-3xl space-y-6">
                {messages.map((message, index) => {
                  const isCopied = copiedId === (message.id || message._id);

                  return (
                    <motion.div
                      key={message.id || message._id || index}
                      initial={{
                        opacity: 0,
                        y: 10,
                        x: message.role === "user" ? 10 : -10,
                        scale: 0.985,
                      }}
                      animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                      transition={{ duration: 0.26, ease: MOTION_EASE }}
                      className={`group flex gap-2 sm:gap-3.5 ${
                        message.role === "user" ? "justify-end" : ""
                      }`}
                    >
                      <div
                        className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          message.role === "user"
                            ? "order-2 bg-indigo-500/20 border border-indigo-500/30 text-indigo-400"
                            : "bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20"
                        }`}
                      >
                        {message.role === "user" ? (
                          <User size={15} />
                        ) : (
                          <Bot size={16} />
                        )}
                      </div>
                      <div
                        className={`relative min-w-0 max-w-[calc(100%-2.75rem)] wrap-anywhere sm:max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-md ${
                          message.role === "user"
                            ? "order-1 rounded-tr-none bg-gradient-to-r from-indigo-600 to-violet-600 text-white"
                            : "rounded-tl-none border border-white/[0.08] bg-slate-900/80 text-slate-200"
                        }`}
                      >
                        {message.role === "user" ? (
                          message.content
                        ) : !message.content ? (
                          <div className="flex items-center gap-2.5 py-1 text-slate-300">
                            <span className="flex gap-1" aria-label="Analyzing">
                              <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.3s]" />
                              <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.15s]" />
                              <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400" />
                            </span>
                            <span className="text-xs font-medium text-slate-400 animate-pulse">
                              Searching meeting knowledge across workspace...
                            </span>
                          </div>
                        ) : (
                          <>
                            <MarkdownRenderer content={message.content} />
                            {responsePhase === "streaming" &&
                              index === messages.length - 1 && (
                                <span className="inline-block h-3.5 w-1.5 ml-1 bg-indigo-400 animate-pulse align-middle" />
                              )}
                            <SourceCitations sources={message.sources} />

                            {/* Copy Message Action */}
                            <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400">
                              <span className="text-[10px] text-slate-500">
                                MeetMind Workspace AI
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    message.id || message._id,
                                    message.content
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:text-white transition cursor-pointer"
                                title="Copy response to clipboard"
                              >
                                {isCopied ? (
                                  <>
                                    <Check
                                      size={11}
                                      className="text-emerald-400"
                                    />
                                    <span className="text-emerald-400">
                                      Copied!
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={11} />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            </div>
          )}
          <div className="border-t border-white/[0.08] bg-slate-950/80 px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-4 backdrop-blur-xl">
            <div className="mx-auto flex max-w-3xl items-end rounded-2xl border border-white/[0.08] bg-slate-900/90 px-2 py-1.5 sm:px-3.5 sm:py-2.5 transition-all duration-200 focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/20">
              <TextareaAutosize
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                disabled={isLoading}
                maxRows={5}
                placeholder="Ask about discussions, decisions or deliverables across all meetings..."
                className="max-h-24 min-w-0 flex-1 resize-none sm:max-h-32 bg-transparent px-1 py-1 text-xs sm:text-sm text-slate-100 placeholder-slate-500 outline-none"
              />

              {isLoading ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40 shadow-md transition cursor-pointer"
                  title="Stop generating"
                >
                  <Square size={13} className="fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => sendMessage()}
                  disabled={!input.trim()}
                  className="ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white disabled:opacity-40 shadow-md transition hover:scale-105 cursor-pointer"
                  title="Send message"
                >
                  <ArrowUp size={16} />
                </button>
              )}
            </div>
            <p className="mx-auto mt-2 max-w-3xl text-center text-[10px] text-slate-500">
              MeetMind AI parses transcripts with semantic context. Verify
              mission-critical details with source recordings.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
