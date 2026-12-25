import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, RefreshCw } from "@/components/icons";
import { OpenChat, type ChatName } from "./ChatSetup";
import instruction from "../lib/study-shortcut.txt?raw";

const MCP_URL = "https://notescsbs.vercel.app/api/mcp";
const OPENAPI_URL = "https://notescsbs.vercel.app/openapi.json";
const SITE_URL = "https://notescsbs.vercel.app";

interface AppGuide {
  badge: string;
  supportsMcp?: boolean;
  supportsOpenApi?: boolean;
  help: string;
  extraTip?: string;
  mobile: string[];
  web: string[];
  save: string;
}

const guides: Record<ChatName, AppGuide> = {
  ChatGPT: {
    badge: "Free: Prompt · Plus/Dev: MCP / Custom GPT",
    supportsMcp: true,
    supportsOpenApi: true,
    help: "https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions",
    mobile: [
      "Open ChatGPT → Settings → Personalization → Custom Instructions.",
      "Turn ON customization and paste the Step 1 prompt.",
      "Optional (Plus/Pro): Connect the MCP URL below under Apps / Developer Mode, or build a Custom GPT using the OpenAPI URL."
    ],
    web: [
      "Click your profile → Settings → Personalization → Custom instructions.",
      "Paste the Step 1 prompt and save.",
      "Optional (Plus/Pro): Add the MCP URL below as a connector, or paste the OpenAPI URL inside a Custom GPT Action."
    ],
    save: "Make sure Web Search is ON when asking without an MCP connector."
  },
  Claude: {
    badge: "Best Free MCP Setup",
    supportsMcp: true,
    help: "https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities",
    mobile: [
      "First add the connector once on claude.ai (web) → Customize → Connectors → Add Custom Web connector named notescsbs.",
      "On mobile, open Profile → Settings → Your Claude → Instructions and paste the Step 1 prompt.",
      "Enable the notescsbs connector inside your chat."
    ],
    web: [
      "Open Profile → Settings → Connectors → Add → Custom → Web. Name it notescsbs and paste the MCP URL below.",
      "Also open Profile → Settings → Your Claude → Instructions and paste the Step 1 prompt.",
      "Toggle notescsbs ON inside any study chat."
    ],
    save: "Claude Free includes 1 custom MCP connector. Works on Web, Desktop & Mobile once added."
  },
  Gemini: {
    badge: "Prompt + Connected App",
    supportsMcp: true,
    help: "https://support.google.com/gemini/answer/16598625",
    mobile: [
      "Open Menu → Profile picture → Personal Intelligence → Instructions for Gemini.",
      "Tap Add (+), paste the Step 1 prompt, and submit.",
      "Optional: Connect the MCP URL below on Gemini Web → Settings → Connected Apps."
    ],
    web: [
      "Open Settings → Personal Intelligence → Instructions for Gemini.",
      "Click Add (+), paste the Step 1 prompt, and submit.",
      "Optional: Under Settings → Connected Apps → Custom apps, paste the MCP URL below (personal English accounts)."
    ],
    save: "Make sure instructions are turned ON before starting your study chat."
  },
  Perplexity: {
    badge: "Hard Domain Lock (notescsbs only)",
    help: "https://www.perplexity.ai/help-center/en/articles/10352961-what-are-projects",
    extraTip: `Inside your Perplexity Project sources/domains, add "${SITE_URL}" so answers stay strictly inside Notes CSBS.`,
    mobile: [
      "Open Projects → create a new project called Notes CSBS.",
      "Open Project Settings → Instructions and paste the Step 1 prompt.",
      "Add notescsbs.vercel.app as the project web source/domain."
    ],
    web: [
      "Click Projects → New Project → name it Notes CSBS.",
      "Open Settings → General → Instructions and paste the Step 1 prompt.",
      "Under Sources/Domains, restrict or prioritize notescsbs.vercel.app."
    ],
    save: "Always ask your @notescsbs questions inside this Project."
  },
  Grok: {
    badge: "Pinned Study Chat",
    help: "https://docs.grok.com/grok/faq",
    mobile: [
      "Open Grok and start a new chat called Notes CSBS Study.",
      "Paste the Step 1 prompt as your first message and send it.",
      "Pin or reuse this chat for all your subjects."
    ],
    web: [
      "Open grok.com and start a new chat.",
      "Paste the Step 1 prompt as your first message and send it.",
      "Turn ON Web/Search mode so Grok reads live Notes CSBS pages."
    ],
    save: "If you open a brand-new chat, paste the Step 1 prompt first."
  },
  Copilot: {
    badge: "Prompt / Custom Instructions",
    help: "https://support.microsoft.com/en-us/microsoft-365-copilot/customize-how-microsoft-365-copilot-responds-to-you",
    mobile: [
      "Open Copilot and start a dedicated study chat.",
      "Send the Step 1 prompt as your first message.",
      "Ask your @notescsbs question in the same chat."
    ],
    web: [
      "Open Copilot → Settings → Personalization → Custom instructions (if available).",
      "Paste the Step 1 prompt and save.",
      "Otherwise, paste the Step 1 prompt as the first message of your study chat."
    ],
    save: "Keep web access enabled so Copilot can fetch live Notes CSBS pages."
  }
};

function CopyButton({
  value,
  label,
  copiedLabel = "Copied!",
  variant = "primary"
}: {
  value: string;
  label: string;
  copiedLabel?: string;
  variant?: "primary" | "outline";
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback prompt if clipboard API blocked
      window.prompt("Copy this text:", value);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={
        variant === "primary"
          ? "study-open"
          : "inline-flex items-center justify-center gap-1.5 rounded-xl border bg-background px-3.5 min-h-10 text-xs sm:text-sm font-semibold hover:border-primary transition-colors"
      }
    >
      {copied ? <Check size={15} /> : <Copy size={15} />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}

export function StudyShortcut({
  chat,
  choose
}: {
  chat: ChatName;
  choose: (name: ChatName) => void;
}) {
  const [mobile, setMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 760px)").matches : false
  );
  const [showPrompt, setShowPrompt] = useState(false);
  const [subject, setSubject] = useState("Computer Networks");
  const [serverStatus, setServerStatus] = useState<"checking" | "online" | "offline">("checking");

  const guide = guides[chat];
  const cleanSubject = subject.trim() || "Computer Networks";

  const templates = [
    {
      title: "Repeated Topics & Frequency",
      prompt: `@notescsbs get ALL question papers and notes for ${cleanSubject}. Analyze which topics repeat again and again, give a Frequency Table (topic, count, paper names, question numbers, URLs), and explain the top repeated topics.`
    },
    {
      title: "Personalized 3-Day Exam Plan",
      prompt: `@notescsbs check the syllabus, notes, and ALL PYQs for ${cleanSubject}. Build a simple 3-day study plan ordered from highest-frequency topics to lowest, linking every block to Notes CSBS URLs.`
    },
    {
      title: "Teach a Unit + Practice Qs",
      prompt: `from NotesCSBS open ${cleanSubject} Unit 1 notes. Teach every concept simply with examples, then give 5 exam-style practice questions with short answers. Use only Notes CSBS.`
    }
  ];

  async function checkServer() {
    setServerStatus("checking");
    try {
      const res = await fetch(`${SITE_URL}/api/v1/health`, { cache: "no-store" });
      setServerStatus(res.ok ? "online" : "offline");
    } catch {
      setServerStatus("offline");
    }
  }

  useEffect(() => {
    void checkServer();
  }, []);

  return (
    <section id="setup" aria-label="Notes CSBS AI setup guide" className="mb-8 scroll-mt-24">
      <div className="study-intro">
        <div>
          <p className="study-overline">Study with AI · 60-Second Setup</p>
          <h1>
            Just say <span>“@notescsbs”</span>
          </h1>
          <p>
            Connect any AI chatbot in 3 easy steps. Get all question papers, repeated-topic
            frequencies, notes, and personalized study plans using <strong>only</strong> Notes CSBS.
          </p>
        </div>
      </div>

      {/* Featured MCP Demo Video */}
      <div
        id="demo-video"
        className="mb-5 scroll-mt-24 rounded-2xl border bg-card p-3 sm:p-4 space-y-3 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
              Watch Demo Video
            </p>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
              See Notes CSBS MCP in action
            </h2>
          </div>
          <CopyButton
            value={`${SITE_URL}/connect#demo-video`}
            label="Share Video"
            copiedLabel="Link Copied!"
            variant="outline"
          />
        </div>
        <div className="overflow-hidden rounded-xl border bg-black aspect-video">
          <video
            src="/notes-csbs-mcp.mp4"
            autoPlay
            muted
            loop
            controls
            playsInline
            preload="auto"
            className="h-full w-full object-contain"
          >
            Your browser does not support video playback.{" "}
            <a href="/notes-csbs-mcp.mp4">Download the Notes CSBS MCP demo video.</a>
          </video>
        </div>
        <p className="px-1 text-xs text-muted-foreground">
          Quick walkthrough showing how to connect ChatGPT, Claude, Gemini, Perplexity, Grok, or Copilot directly to Notes CSBS. Plays muted automatically; tap the speaker icon for sound.
        </p>
      </div>

      {/* Live Server Health Status */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={
              "h-2.5 w-2.5 rounded-full " +
              (serverStatus === "online"
                ? "bg-emerald-500"
                : serverStatus === "offline"
                  ? "bg-red-500"
                  : "bg-amber-500 animate-pulse")
            }
          />
          <span className="font-semibold text-foreground">
            {serverStatus === "online"
              ? "Notes CSBS MCP & API Online"
              : serverStatus === "offline"
                ? "Could not reach MCP API right now"
                : "Checking Notes CSBS AI server..."}
          </span>
          <span className="hidden sm:inline text-muted-foreground">· Free · No API key · Read-only</span>
        </div>
        <button
          type="button"
          onClick={() => void checkServer()}
          className="inline-flex items-center gap-1 rounded-lg border px-2.5 min-h-7 font-semibold hover:border-primary"
        >
          <RefreshCw size={12} className={serverStatus === "checking" ? "animate-spin" : ""} />
          <span>Recheck</span>
        </button>
      </div>

      {/* AI App Selector Tabs */}
      <div role="group" aria-label="Choose your AI assistant" className="study-switch study-apps mb-4">
        {(Object.keys(guides) as ChatName[]).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === chat}
            onClick={() => choose(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <div key={chat} className="study-composer setup-steps">
        {/* STEP 1 */}
        <section>
          <div className="flex flex-wrap items-center gap-2">
            <h2>Copy the strict @notescsbs prompt</h2>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
              {guide.badge}
            </span>
          </div>
          <p>
            Paste this once so {chat} uses <strong>only</strong> Notes CSBS (never random websites)
            whenever you write <code>@notescsbs</code> or <code>from NotesCSBS</code>.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <CopyButton value={instruction.trim()} label="Copy Setup Prompt" copiedLabel="Prompt Copied!" />
            <button
              type="button"
              className="text-primary underline underline-offset-4 text-sm font-medium py-2"
              aria-expanded={showPrompt}
              onClick={() => setShowPrompt((v) => !v)}
            >
              {showPrompt ? "Hide prompt" : "Read prompt"}
            </button>
          </div>
          {showPrompt && (
            <textarea
              aria-label="Strict Notes CSBS prompt"
              rows={8}
              readOnly
              value={instruction.trim()}
              onFocus={(e) => e.currentTarget.select()}
              className="mt-3 w-full"
            />
          )}
        </section>

        {/* STEP 2 */}
        <section>
          <h2>Add it to {chat}</h2>
          <div role="group" aria-label="Device" className="study-switch w-fit my-3">
            <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>
              Phone app
            </button>
            <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>
              Laptop / Web
            </button>
          </div>

          <ol className="list-decimal pl-5 space-y-2 text-sm sm:text-[15px]">
            {(mobile ? guide.mobile : guide.web).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>

          <p className="mt-3 text-xs sm:text-sm text-muted-foreground">{guide.save}</p>
          {guide.extraTip && (
            <p className="mt-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs sm:text-sm text-foreground">
              <strong>Tip:</strong> {guide.extraTip}
            </p>
          )}

          {/* Inline One-Click Connector URLs (no more hunting in buried accordion!) */}
          {(guide.supportsMcp || guide.supportsOpenApi) && (
            <div className="mt-4 rounded-xl border bg-muted/40 p-3.5 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Quick Connector URLs (Optional, for direct MCP / Custom GPT)
              </p>
              {guide.supportsMcp && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2">
                  <code className="text-xs font-mono break-all">{MCP_URL}</code>
                  <CopyButton value={MCP_URL} label="Copy MCP URL" copiedLabel="URL Copied!" variant="outline" />
                </div>
              )}
              {guide.supportsOpenApi && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2">
                  <code className="text-xs font-mono break-all">{OPENAPI_URL}</code>
                  <CopyButton value={OPENAPI_URL} label="Copy OpenAPI URL" copiedLabel="Copied!" variant="outline" />
                </div>
              )}
            </div>
          )}

          <div className="flex gap-4 items-center flex-wrap mt-4">
            <OpenChat name={chat} />
            <a
              className="inline-flex items-center gap-1 text-sm text-primary underline underline-offset-4"
              href={guide.help}
              target="_blank"
              rel="noreferrer"
            >
              {chat} official guide <ExternalLink size={14} />
            </a>
          </div>
        </section>

        {/* STEP 3 */}
        <section>
          <h2>Try a real prompt now</h2>
          <p>Type any subject below and copy one of these ready-made prompts into {chat}:</p>

          <label className="mt-2 mb-3 block max-w-sm text-xs font-semibold text-muted-foreground">
            Subject name or code
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Computer Networks, Java, ERP, DBMS"
              className="mt-1 block w-full min-h-11 rounded-xl border border-border bg-background px-3 text-sm font-normal text-foreground"
            />
          </label>

          <div className="grid gap-3">
            {templates.map((item) => (
              <div key={item.title} className="rounded-xl border bg-background p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm text-foreground">{item.title}</strong>
                  <CopyButton value={item.prompt} label="Copy Prompt" copiedLabel="Copied!" variant="outline" />
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {item.prompt}
                </p>
              </div>
            ))}
          </div>

          <details className="mt-4">
            <summary className="cursor-pointer font-semibold py-2 text-sm">
              Not getting real Notes CSBS citations?
            </summary>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Turn ON Web Search or the <code>notescsbs</code> connector inside the chat. If an AI
              app says it cannot open links on your account, scroll down and open{" "}
              <strong>“Chat can’t open links? Prepare a message with the source text”</strong>.
            </p>
          </details>
        </section>
      </div>
    </section>
  );
}
