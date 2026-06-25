"use client";

import { useMemo, useState } from "react";
import TopNav from "@/app/components/TopNav";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type DetectedConcept = {
  subject: string;
  concept: string;
};

type SaveConceptPayload = {
  subject: string;
  concept: string;
  masteryLevel: string;
  overviewGist: string;
  deepDiveGist: string[];
  strongAreas: string[];
  weakAreas: string[];
  nextSteps: string[];
  notes: string;
};

const initialConcept: DetectedConcept = { subject: "", concept: "" };

function parseConceptData(text: string, detected: DetectedConcept): SaveConceptPayload {
  const sections = text.replace(/\r/g, "").split(/\n{2,}/);
  const lower = text.toLowerCase();

  const findSection = (keywords: string[]) => {
    const regex = new RegExp(`(?:${keywords.join("|")})[:\-]?\\s*([\s\S]*?)(?=\\n(?:\\s*[-*]\\s|\\n{2,}|$))`, "i");
    const match = text.match(regex);
    return match ? match[1].trim() : "";
  };

  const getList = (keywords: string[]) => {
    const chunk = findSection(keywords);
    if (!chunk) return [];
    return chunk
      .split(/\n|\r/)
      .map((line) => line.replace(/^[-*\s]+/, "").trim())
      .filter(Boolean);
  };

  const overviewGist = findSection(["overview", "summary", "gist"]);
  const deepDiveGist = getList(["deep dive", "deep-dive", "detail", "details"]);
  const strongAreas = getList(["strong areas", "strengths", "strong points"]);
  const weakAreas = getList(["weak areas", "weaknesses", "weak points"]);
  const nextSteps = getList(["next steps", "next step", "follow-up", "what to do next"]);

  const notes = sections
    .filter((section) =>
      !/overview|summary|gist|deep dive|detail|strong areas|weak areas|next steps|notes/i.test(section)
    )
    .join("\n\n")
    .trim();

  return {
    subject: detected.subject,
    concept: detected.concept,
    masteryLevel: lower.includes("proficient") || lower.includes("strong")
      ? "Proficient"
      : lower.includes("introduced") || lower.includes("developing")
      ? "Developing"
      : "Introduced",
    overviewGist: overviewGist || sections[0] || "",
    deepDiveGist: deepDiveGist.length ? deepDiveGist : [],
    strongAreas: strongAreas.length ? strongAreas : [],
    weakAreas: weakAreas.length ? weakAreas : [],
    nextSteps: nextSteps.length ? nextSteps : [],
    notes: notes,
  };
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detectedConcept, setDetectedConcept] = useState<DetectedConcept>(initialConcept);
  const [saveEnabled, setSaveEnabled] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string>("");
  const lastAssistantText = useMemo(() => {
    const last = [...messages].reverse().find((message) => message.role === "assistant");
    return last?.text ?? "";
  }, [messages]);
  const latestAssistantMessage = useMemo(
    () => [...messages].reverse().find((message) => message.role === "assistant") ?? null,
    [messages]
  );

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    setError("");
    setSaveStatus("");
    setSaveEnabled(false);

    const messageId = `${Date.now()}-${Math.random()}`;
    const userMessage: Message = { id: messageId, role: "user", text: input.trim() };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const detectResponse = await fetch("/api/detect-concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage: userMessage.text }),
      });

      if (!detectResponse.ok) {
        throw new Error("Failed to detect concept.");
      }

      const detectJson = await detectResponse.json();
      const detected: DetectedConcept = {
        subject: detectJson.subject ?? "",
        concept: detectJson.concept ?? "",
      };
      setDetectedConcept(detected);

      const chatResponse = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage: userMessage.text,
          subject: detected.subject,
          concept: detected.concept,
        }),
      });

      if (!chatResponse.ok || !chatResponse.body) {
        throw new Error("Failed to receive chat response.");
      }

      const reader = chatResponse.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      const assistantId = `${Date.now()}-${Math.random()}-assistant`;
      setMessages((current) => [...current, { id: assistantId, role: "assistant", text: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        assistantText += chunk;
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId ? { ...message, text: assistantText } : message
          )
        );
      }

      if (detected.subject && detected.concept) {
        setSaveEnabled(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!detectedConcept.subject || !detectedConcept.concept) return;
    setSaveStatus("Saving...");
    const payload = parseConceptData(lastAssistantText, detectedConcept);

    try {
      const response = await fetch("/api/save-concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Unable to save progress.");
      }

      setSaveStatus("Saved successfully.");
      setSaveEnabled(false);
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : "Save failed.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <TopNav />
      <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 rounded-3xl border border-slate-800/80 bg-slate-900/90 p-5 shadow-xl shadow-slate-950/50 backdrop-blur-xl sm:p-8">
          <div className="flex flex-col gap-1">
            <p className="text-sm uppercase tracking-[0.24em] text-sky-400/70">Study Agent</p>
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Concept chat</h1>
            <p className="max-w-2xl text-sm text-slate-400 sm:text-base">
              Send a question, detect the learning concept, and get a streamed explanation. Save progress when a concept is detected.
            </p>
          </div>
        </div>

        <section className="flex-1 overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/80 shadow-xl shadow-slate-950/40">
          <div className="flex max-h-[68vh] flex-col gap-4 overflow-y-auto p-5 sm:p-6" style={{ minHeight: 0 }}>
            {messages.length === 0 ? (
              <div className="rounded-3xl border border-slate-800/90 bg-slate-950/80 p-8 text-center text-slate-500">
                Start the conversation by asking about a concept.
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex w-full ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-3xl border px-4 py-3 text-sm leading-6 shadow-sm sm:text-base ${
                      message.role === "user"
                        ? "bg-slate-800 text-slate-100 border-slate-700"
                        : "bg-slate-900/95 text-slate-200 border-slate-700"
                    }`}
                  >
                    {message.role === "assistant" && <div className="mb-2 text-xs uppercase tracking-[0.2em] text-slate-500">Assistant</div>}
                    {message.role === "user" && <div className="mb-2 text-xs uppercase tracking-[0.2em] text-sky-400/70">You</div>}
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {latestAssistantMessage && saveEnabled && detectedConcept.subject && detectedConcept.concept ? (
            <div className="border-t border-slate-800/80 bg-slate-950/80 p-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-slate-400">Detected concept: <span className="text-slate-100">{detectedConcept.subject} / {detectedConcept.concept}</span></p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    className="rounded-full bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={handleSave}
                  >
                    Save progress
                  </button>
                  {saveStatus ? <span className="text-sm text-slate-400">{saveStatus}</span> : null}
                </div>
              </div>
            </div>
          ) : null}

          <div className="border-t border-slate-800/90 bg-slate-950/80 p-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label htmlFor="message" className="sr-only">
                Message
              </label>
              <input
                id="message"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    handleSend();
                  }
                }}
                className="min-h-[3rem] flex-1 rounded-2xl border border-slate-800/90 bg-slate-950/95 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                placeholder="Ask about a concept…"
                disabled={loading}
              />
              <button
                className="inline-flex h-12 items-center justify-center rounded-2xl bg-sky-500 px-5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={handleSend}
                disabled={loading}
              >
                {loading ? "Sending…" : "Send"}
              </button>
            </div>
            {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
          </div>
        </section>
      </main>
    </div>
  );
}
