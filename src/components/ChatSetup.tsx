import { useState } from "react";
import { Copy, ExternalLink } from "@/components/icons";

const chats = {
  ChatGPT: {
    url: "https://chatgpt.com/",
    help: "https://help.openai.com/en/articles/11487775-connected-apps-in-chatgpt",
    steps: [
      "Find resources below and select the files you want to study.",
      "Choose Prepare text, review the excerpts and copy your question.",
      "Open ChatGPT and paste it into a new chat. No connector is required."
    ],
    note: "Notes CSBS is awaiting directory submission. Typing @mcpnotescsbs alone won’t connect ChatGPT."
  },
  Claude: {
    url: "https://claude.ai/new",
    help: "https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities",
    steps: [
      "Copy the server address below. Open Claude on the web and go to Customize → Connectors.",
      "Choose Add → Custom → Web. Name it mcpnotescsbs, paste the address and confirm.",
      "Enable the connector in a new chat and ask Claude to use Notes CSBS."
    ],
    note: "Claude Free allows one custom connector. If setup is unavailable on your phone, use the web app on a computer."
  },
  Gemini: {
    url: "https://gemini.google.com/app",
    help: "https://support.google.com/gemini/answer/17209137",
    steps: [
      "Copy the server address below. On a computer, open Gemini → Settings → Connected Apps.",
      "Under Custom apps, add the address, choose Next and follow the setup prompts.",
      "In a chat on the same account, type @ and choose the connected app from the suggestions."
    ],
    note: "Custom apps require an eligible personal Google account with History on and English selected. School accounts can use the copy option below."
  }
};
export type ChatName = keyof typeof chats;
export function OpenChat({name}:{name:ChatName}) {
  return <a href={chats[name].url} target="_blank" rel="noopener noreferrer" className="study-open">Open {name} <ExternalLink /></a>;
}

const prompt = "Use Notes CSBS to find the 2026 ERP CIE 1, 2 and 3 papers. Read all three, compare recurring topics and cite each paper and page. Flag anything you couldn’t read.";
const address = "https://notescsbs.vercel.app/api/mcp";

export function ChatSetup({name,choose}:{name:ChatName;choose:(value:ChatName)=>void}) {
  const [status,setStatus]=useState("");
  const [manual,setManual]=useState("");
  const chat=chats[name];
  async function copy(value:string,label:string){
    setManual("");
    try {
      await navigator.clipboard.writeText(value);
      setStatus(label+" copied.");
    } catch {
      setManual(value);
      setStatus("Select and copy the text below.");
    }
  }
  return <section aria-label="Chat setup" className="rounded-2xl border bg-card p-4 sm:p-6 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold text-xl">Choose your chat</h2>
      <span className="text-xs text-muted-foreground">Read-only access to public files</span>
    </div>
    <div role="group" aria-label="Choose your chat" className="grid grid-cols-3 p-1 rounded-xl bg-muted gap-1">
      {(Object.keys(chats) as ChatName[]).map(key=><button key={key} aria-pressed={name===key}
        onClick={()=>{choose(key);setStatus("");setManual("")}}
        className={"min-h-11 text-sm font-semibold rounded-lg transition-colors motion-reduce:transition-none "+(name===key?"bg-background text-foreground shadow-sm":"text-muted-foreground hover:text-foreground")}>{key}</button>)}
    </div>
    <ol className="space-y-2 text-sm leading-relaxed">
      {chat.steps.map((step,i)=><li key={step} className="flex items-start gap-3"><span aria-hidden="true" className="rounded-full w-6 h-6 shrink-0 bg-primary/10 text-primary grid place-items-center font-semibold">{i+1}</span><span>{step}</span></li>)}
    </ol>
    <p className="text-sm text-muted-foreground">{chat.note}</p>
    <div className="flex flex-wrap items-center gap-3">
      {name==="ChatGPT"?<a href="#resources" className="study-open">Choose resources</a>:<>
        <button className="study-open" onClick={()=>copy(address,"Server address")}><Copy/> Copy server address</button>
        <OpenChat name={name}/>
      </>}
      <a className="text-sm text-primary underline underline-offset-4" href={chat.help} target="_blank" rel="noreferrer">{name} setup help</a>
    </div>
    {name!=="ChatGPT"&&<details className="border-t pt-3 text-sm">
      <summary className="cursor-pointer font-medium">Test the connector after setup</summary>
      <p className="my-3">{prompt}</p>
      <button className="study-open" onClick={()=>copy(prompt,"Question")}><Copy/> Copy test question</button>
      <p className="mt-2 text-muted-foreground">Check for search and fetch tool calls, then open a citation to verify the answer.</p>
    </details>}
    <div role="status" className="text-sm text-primary empty:hidden">{status}</div>
    {manual&&<textarea className="w-full rounded-lg border p-2 bg-background text-sm" aria-label="Copy manually" value={manual} readOnly onFocus={e=>e.target.select()}/>}
  </section>;
}
