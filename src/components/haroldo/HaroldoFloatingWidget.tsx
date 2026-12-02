"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Maximize2,
  MessageCircle,
  PhoneCall,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface WidgetMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Não sei se o que vivo é abuso",
  "Sinto culpa o tempo todo",
  "Como me proteger emocionalmente?",
];

const CLIENT_CRISIS_REGEX =
  /(suicid|me matar|tirar a pr[oó]pria vida|acabar com tudo|n[aã]o quero mais viver|quero morrer|vontade de morrer|me machucar|automutil|vai me matar|amea[cç]a de morte|me agredindo agora)/i;

const INITIAL_MESSAGE: WidgetMessage = {
  id: "widget-greeting",
  role: "assistant",
  content:
    "Olá, eu sou o H.Aroldo. Este chat é sigiloso e efêmero. Se quiser desabafar ou organizar uma situação que está pesando, pode escrever por aqui.",
};

export function HaroldoFloatingWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<WidgetMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [crisisActive, setCrisisActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const shouldHide =
    pathname === "/haroldo" ||
    pathname.startsWith("/haroldo/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !open) return;
    if (messages.length <= 1 && !crisisActive) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: isStreaming ? "auto" : "smooth",
    });
  }, [messages, crisisActive, isStreaming, open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        textareaRef.current?.focus({ preventScroll: true });
      });
    }
  }, [open]);

  if (shouldHide) {
    return null;
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;

    setErrorMessage("");
    if (CLIENT_CRISIS_REGEX.test(trimmed)) {
      setCrisisActive(true);
    }

    const userMsg: WidgetMessage = {
      id: `w-user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const assistantId = `w-assistant-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setInput("");
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "widget-greeting")
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await fetch("/api/haroldo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
        signal: controller.signal,
      });

      if (response.headers.get("X-Haroldo-Crisis") === "true") {
        setCrisisActive(true);
      }

      if (!response.ok || !response.body) {
        const errData = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errData.error ?? "Não foi possível obter resposta agora."
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        accumulated += decoder.decode(value, { stream: true });
        let displayContent = accumulated;
        if (displayContent.includes("[CRISE]")) {
          setCrisisActive(true);
          displayContent = displayContent.replace(/\[CRISE\]\s*/g, "");
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: displayContent } : m
          )
        );
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        return;
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Erro de conexão ao conversar com o H.Aroldo."
      );
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
      requestAnimationFrame(() => {
        textareaRef.current?.focus({ preventScroll: true });
      });
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleClear() {
    abortRef.current?.abort();
    setIsStreaming(false);
    setCrisisActive(false);
    setErrorMessage("");
    setMessages([INITIAL_MESSAGE]);
  }

  const hasUserMessages = messages.some((m) => m.role === "user");

  return (
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end sm:bottom-6 sm:right-6 print:hidden">
      {open && (
        <section
          role="dialog"
          aria-label="Conversa rápida com o H.Aroldo"
          className="mb-3 flex h-[min(560px,78vh)] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-xl border border-[#015E57] bg-[#112536] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[#1E3A52] bg-[#021729] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#015E57] bg-[#112536] text-xs font-semibold text-[#2DD4BF]"
              >
                H.A
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight text-white">
                  H.Aroldo
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] text-[#2DD4BF]">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>Conversa efêmera e sigilosa</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {hasUserMessages && (
                <button
                  type="button"
                  onClick={handleClear}
                  title="Apagar conversa agora"
                  aria-label="Apagar conversa agora"
                  className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[#112536] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <Link
                href="/haroldo"
                onClick={() => setOpen(false)}
                title="Abrir em tela cheia"
                aria-label="Abrir H.Aroldo em tela cheia"
                className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[#112536] hover:text-white"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Minimizar"
                aria-label="Minimizar conversa com o H.Aroldo"
                className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[#112536] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Crisis alert banner */}
          {crisisActive && (
            <div
              role="alert"
              className="border-b border-[#DC2626]/60 bg-[#991B1B]/30 px-4 py-3 text-xs text-white"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]"
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <p className="font-semibold">
                    Apoio imediato e gratuito no Brasil:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <a
                      href="tel:188"
                      className="inline-flex items-center gap-1 rounded-md bg-[#015E57] px-2.5 py-1 font-semibold text-white"
                    >
                      <PhoneCall className="h-3 w-3" aria-hidden="true" />
                      <span>CVV 188</span>
                    </a>
                    <a
                      href="tel:190"
                      className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#021729] px-2.5 py-1 font-semibold text-white"
                    >
                      <span>PM 190</span>
                    </a>
                    <a
                      href="tel:192"
                      className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#021729] px-2.5 py-1 font-semibold text-white"
                    >
                      <span>SAMU 192</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          <div
            ref={containerRef}
            role="log"
            aria-live="polite"
            aria-label="Mensagens com o H.Aroldo"
            className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
          >
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-1",
                    isUser ? "items-end" : "items-start"
                  )}
                >
                  <span className="text-[10px] font-medium uppercase tracking-wider text-[#94A3B8]">
                    {isUser ? "Você" : "H.Aroldo"}
                  </span>
                  <div
                    className={cn(
                      "max-w-[88%] whitespace-pre-wrap rounded-lg px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px]",
                      isUser
                        ? "border border-[#027A71] bg-[#015E57] text-white"
                        : "border border-[#1E3A52] bg-[#021729] text-[#F1F5F9]"
                    )}
                  >
                    {msg.content || (
                      <span className="text-[#94A3B8]">Escrevendo...</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Starter suggestions */}
          {!hasUserMessages && (
            <div className="border-t border-[#1E3A52] bg-[#021729]/50 px-4 py-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-lg border border-[#015E57]/80 bg-[#021729] px-2.5 py-1.5 text-left text-[11px] font-medium text-[#CBD5E1] transition-colors hover:bg-[#015E57] hover:text-white cursor-pointer disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-[#1E3A52] bg-[#021729] p-3"
          >
            {errorMessage && (
              <p role="alert" className="mb-2 text-[11px] text-[#F87171]">
                {errorMessage}
              </p>
            )}
            <div className="flex items-end gap-2">
              <label htmlFor="haroldo-widget-input" className="sr-only">
                Escreva sua mensagem para o H.Aroldo
              </label>
              <textarea
                ref={textareaRef}
                id="haroldo-widget-input"
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(input);
                  }
                }}
                placeholder="Escreva no seu ritmo..."
                disabled={isStreaming}
                className="max-h-24 flex-1 resize-none rounded-lg border-[1.5px] border-[#015E57] bg-[#112536] px-3 py-2 text-xs text-white placeholder:text-[#94A3B8] focus:border-[#2DD4BF] focus:outline-none disabled:opacity-60 sm:text-sm"
              />
              <button
                type="submit"
                disabled={isStreaming || input.trim().length === 0}
                aria-label="Enviar mensagem"
                className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-[#015E57] text-white transition-colors hover:bg-[#027A71] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={
          open
            ? "Fechar conversa com o H.Aroldo"
            : "Abrir conversa rápida com o H.Aroldo"
        }
        className="inline-flex items-center gap-2.5 rounded-full border border-[#2DD4BF]/40 bg-[#015E57] px-4 py-3 text-sm font-semibold text-white shadow-xl transition-all hover:bg-[#027A71] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF] focus:ring-offset-2 focus:ring-offset-[#021729] cursor-pointer"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">
          {open ? "Fechar H.Aroldo" : "Conversar com o H.Aroldo"}
        </span>
        <span className="sm:hidden">{open ? "Fechar" : "H.Aroldo"}</span>
      </button>
    </div>
  );
}
