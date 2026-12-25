import { useState } from "react";
import { Check, Copy, ExternalLink, Terminal } from "@/components/icons";

const PAPER_PROMPT = "From NotesCSBS only, use DBMS notes and syllabus to identify topics. Run analyze_pyqs for all CIE and SEE papers, follow every nextStart, and combine the counts. Verify the questions, cite pages, list unreadable papers and make a two-day revision plan.";
const MCP_URL = "https://notescsbs.vercel.app/api/mcp";
const OPENAPI_URL = "https://notescsbs.vercel.app/openapi.json";
const CURSOR_CONFIG_B64 =
  typeof btoa === "function"
    ? btoa(JSON.stringify({ url: MCP_URL }))
    : "";
const CURSOR_DEEPLINK = `cursor://anysphere.cursor-deeplink/mcp/install?name=notescsbs&config=${encodeURIComponent(CURSOR_CONFIG_B64)}`;
const VSCODE_DEEPLINK = `vscode:mcp/install?${encodeURIComponent(
  JSON.stringify({ name: "notescsbs", type: "http", url: MCP_URL })
)}`;

const connectors = {
  Claude: {
    url: "https://claude.ai/new",
    help: "https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities",
    steps: [
      "Copy the server address below. Open Claude on the web → Customize → Connectors.",
      "Choose Add → Custom → Web. Name it notescsbs, paste the address and save.",
      "Enable it in chat and ask for a paper from NotesCSBS."
    ],
    note: "Claude Free allows one custom connector. Works on Claude Web, Desktop, and Mobile once added."
  },
  ChatGPT: {
    url: "https://chatgpt.com/",
    help: "https://help.openai.com/en/articles/11487775-connected-apps-in-chatgpt",
    steps: [
      "If your account offers developer mode for custom apps, add the MCP URL as notescsbs.",
      "If you build custom GPTs, you can also use the OpenAPI schema for a GPT action.",
      "You can also use the shared prompt above."
    ],
    note: "Both the MCP Server URL (Streamable HTTP) and the OpenAPI 3.1 schema are public and require no login or API key."
  },
  Gemini: {
    url: "https://gemini.google.com/app",
    help: "https://support.google.com/gemini/answer/17209137",
    steps: [
      "Copy the server address below. On a computer, open Gemini → Settings → Connected Apps.",
      "Under Custom apps, paste the address, click Next and approve the read-only connection.",
      "On web or mobile, type @ and select Notes CSBS (or just mention notescsbs)."
    ],
    note: "Requires an eligible personal Google account with History on and English selected. Use the copy option below on workspace/school accounts."
  },
  "CLI & IDEs": {
    url: "https://modelcontextprotocol.io/docs/develop/connect-local-servers",
    help: "https://notescsbs.vercel.app/.well-known/mcp/server-card.json",
    steps: [
      "Run ONE command below (or click Cursor / VS Code to install directly).",
      "No PDF downloads, no Supabase keys, and no heavy OCR packages needed.",
      "After connecting once, ask any coding agent for notes, syllabi, labs, or PYQs from notescsbs."
    ],
    note: "All clients connect directly to the hosted read-only Streamable HTTP server at https://notescsbs.vercel.app/api/mcp."
  }
};

export type ConnectorName = keyof typeof connectors;
export const chats = {
  ChatGPT:connectors.ChatGPT, Claude:connectors.Claude, Gemini:connectors.Gemini,
  Grok:{url:"https://grok.com/"}, Perplexity:{url:"https://www.perplexity.ai/"}, Copilot:{url:"https://copilot.microsoft.com/"}
};
export type ChatName = keyof typeof chats;

const CLI_COMMANDS = [
  { label: "Claude Code", cmd: `claude mcp add --transport http notescsbs ${MCP_URL}` },
  { label: "Codex CLI", cmd: `codex mcp add notescsbs --url ${MCP_URL}` },
  { label: "Gemini CLI", cmd: `gemini mcp add --transport http notescsbs ${MCP_URL}` },
  { label: "Universal stdio bridge (npx)", cmd: "npx -y notes-csbs-mcp" },
];

export function OpenChat({ name }: { name: ChatName }) {
  return (
    <a href={chats[name].url} target="_blank" rel="noopener noreferrer" className="study-open">
      Open {name} <ExternalLink />
    </a>
  );
}

const TEST_PROMPT =
  "@notescsbs get all Computer Networks question papers and notes. Show a Frequency Table of repeated topics with paper names, question numbers, and source URLs.";

export function ChatSetup({ name, choose }: { name: ConnectorName; choose: (value: ConnectorName) => void }) {
  const [status, setStatus] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [manual, setManual] = useState("");
  const chat = connectors[name];

  async function copy(value: string, label: string, key = label) {
    setManual("");
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setStatus(`${label} copied.`);
      window.setTimeout(() => setCopiedKey((old) => (old === key ? "" : old)), 2200);
    } catch {
      setManual(value);
      setStatus("Select and copy the text below.");
    }
  }

  return (
    <section aria-label="Connect Notes CSBS MCP" className="rounded-2xl border bg-card p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-xl">Advanced connector setup</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Server ID: <code className="text-foreground font-semibold">notescsbs</code> · Read-only · No API key · No login
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border px-3 min-h-9 text-xs font-semibold hover:border-primary"
          onClick={() => copy(MCP_URL, "MCP URL", "top-url")}
        >
          {copiedKey === "top-url" ? <Check size={14} /> : <Copy size={14} />}
          {copiedKey === "top-url" ? "Copied URL" : "Copy MCP URL"}
        </button>
      </div>

      <div className="rounded-xl bg-muted/60 border px-3 py-2.5 flex items-center justify-between gap-2 overflow-x-auto">
        <code className="text-xs sm:text-sm font-mono whitespace-nowrap">{MCP_URL}</code>
      </div>

      <div className="rounded-xl border p-4 space-y-2">
        <h3 className="font-semibold">Try a past paper analysis</h3>
        <p className="text-sm text-muted-foreground">{PAPER_PROMPT}</p>
        <button type="button" className="inline-flex items-center gap-2 text-sm font-medium text-primary"
          onClick={() => copy(PAPER_PROMPT, "Analysis prompt", "analysis")}>
          <Copy size={14} />{copiedKey === "analysis" ? "Copied" : "Copy example"}
        </button>
        <p className="text-xs text-muted-foreground">Connect first, then replace DBMS with your subject. Notes CSBS requires no API key. Your chat app controls connector access.</p>
      </div>

      <div role="group" aria-label="Choose your AI app" className="grid grid-cols-2 sm:grid-cols-4 p-1 rounded-xl bg-muted gap-1">
        {(Object.keys(connectors) as ConnectorName[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={name === key}
            onClick={() => {
              choose(key);
              setStatus("");
              setManual("");
            }}
            className={
              "min-h-10 text-sm font-semibold rounded-lg transition-colors motion-reduce:transition-none " +
              (name === key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            {key}
          </button>
        ))}
      </div>

      <ol className="space-y-2 text-sm leading-relaxed">
        {chat.steps.map((step, i) => (
          <li key={step} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="rounded-full w-6 h-6 shrink-0 bg-primary/10 text-primary grid place-items-center font-semibold text-xs mt-0.5"
            >
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      {name === "CLI & IDEs" && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap gap-2">
            <a href={CURSOR_DEEPLINK} className="study-open text-sm">
              Install in Cursor <ExternalLink size={15} />
            </a>
            <a href={VSCODE_DEEPLINK} className="inline-flex items-center gap-2 px-4 min-h-11 rounded-xl border font-semibold text-sm hover:border-primary">
              Install in VS Code <ExternalLink size={15} />
            </a>
          </div>
          <div className="space-y-2">
            {CLI_COMMANDS.map(({ label, cmd }) => (
              <div
                key={label}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl border bg-background px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-muted-foreground mb-0.5 flex items-center gap-1">
                    <Terminal size={12} /> {label}
                  </div>
                  <code className="block font-mono overflow-x-auto whitespace-nowrap text-foreground">
                    {cmd}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => copy(cmd, `${label} command`, label)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 min-h-8 font-semibold hover:border-primary"
                >
                  {copiedKey === label ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey === label ? "Copied" : "Copy"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm text-muted-foreground">{chat.note}</p>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="study-open"
          onClick={() => copy(MCP_URL, "Server address", "btn-url")}
        >
          {copiedKey === "btn-url" ? <Check /> : <Copy />} Copy MCP URL
        </button>
        {name === "ChatGPT" && (
          <button
            type="button"
            className="inline-flex items-center gap-2 px-4 min-h-11 rounded-xl border font-semibold text-sm hover:border-primary"
            onClick={() => copy(OPENAPI_URL, "OpenAPI schema URL", "openapi")}
          >
            {copiedKey === "openapi" ? <Check size={15} /> : <Copy size={15} />}
            Copy OpenAPI URL
          </button>
        )}
        {name !== "CLI & IDEs" && <OpenChat name={name} />}
        <a
          className="text-sm text-primary underline underline-offset-4"
          href={chat.help}
          target="_blank"
          rel="noreferrer"
        >
          {name === "CLI & IDEs" ? "MCP server card" : `${name} setup help`}
        </a>
      </div>

      <details className="border-t pt-3 text-sm">
        <summary className="cursor-pointer font-medium">Test after connecting</summary>
        <p className="my-3">{TEST_PROMPT}</p>
        <button
          type="button"
          className="study-open"
          onClick={() => copy(TEST_PROMPT, "Test prompt", "test-prompt")}
        >
          {copiedKey === "test-prompt" ? <Check /> : <Copy />} Copy test prompt
        </button>
        <p className="mt-2 text-muted-foreground">
          The agent should call <code>study_pack</code> (or <code>search</code> + <code>fetch</code>) once and cite real Notes CSBS pages.
        </p>
      </details>

      <div role="status" className="text-sm text-primary empty:hidden">
        {status}
      </div>
      {manual && (
        <textarea
          className="w-full rounded-lg border p-2 bg-background text-sm"
          aria-label="Copy manually"
          value={manual}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      )}
    </section>
  );
}
