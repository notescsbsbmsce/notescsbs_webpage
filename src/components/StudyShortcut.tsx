import { useState } from "react";
import { Check, Copy, ExternalLink } from "@/components/icons";
import { OpenChat, type ChatName } from "./ChatSetup";
import instruction from "../lib/study-shortcut.txt?raw";

const guides = {
  ChatGPT: {
    help:"https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions",
    mobile:["In Settings, tap Customize ChatGPT.", "Turn on Enable customization. Find the Custom Instructions field."],
    web:["Open Settings and choose Personalization.", "Under Custom instructions, choose ChatGPT. Enable instructions if prompted."],
    save:"Paste the text after any existing instructions and save your changes."
  },
  Claude: {
    help:"https://support.claude.com/en/articles/10185728-use-claude-s-personalization-features",
    mobile:["Open the menu and tap your profile to find Settings. If you don’t see these options, use Claude in your browser.", "Choose Your Claude and look for Instructions. Older versions call this Account → Instructions for Claude."],
    web:["Open your profile menu and select Settings.", "Choose Your Claude → Instructions. In the older layout, choose Account → Instructions for Claude."],
    save:"Add the copied text to your instructions and save. These apply across your Claude account."
  },
  Gemini: {
    help:"https://support.google.com/gemini/answer/16598625",
    mobile:["Open the menu and tap your profile picture or initial.", "Choose Personal Intelligence → Instructions for Gemini."],
    web:["Open the menu and select Settings.", "Choose Personal Intelligence → Instructions for Gemini."],
    save:"Choose Add (+), paste the instruction and select Submit. Check that instructions are turned on."
  },
  Grok: {
    help:"https://docs.grok.com/grok/faq",
    mobile:["Open Grok and start a new conversation for your courses.", "Paste the shared prompt as your first message and send it."],
    web:["Open grok.com and start a new conversation for your courses.", "Paste the shared prompt as your first message and send it."],
    save:"Keep using this conversation. If you start another one, paste the prompt there too."
  },
  Perplexity: {
    help:"https://www.perplexity.ai/help-center/en/articles/10352961-what-are-projects",
    mobile:["Open Projects and create a private project called Notes CSBS. If Projects is missing, use the web version.", "Open the project settings and look under General for instructions."],
    web:["Open Projects and create a private project called Notes CSBS.", "Open its settings and find the instructions under General."],
    save:"Paste the prompt and save it. Start your study questions inside that project."
  },
  Copilot: {
    help:"https://support.microsoft.com/en-us/microsoft-365-copilot/customize-how-microsoft-365-copilot-responds-to-you",
    mobile:["Open Copilot and start a study chat.", "Send the shared prompt as your first message. Keep using this chat, or use the browser instructions to look for account settings."],
    web:["Open Copilot. Look under Settings and more → Chat settings.", "If available, open Personalization → Custom instructions, enable it and save the prompt there."],
    save:"If custom instructions are unavailable, send the prompt in a study chat and continue in that conversation."
  }
};
const question="Compare ERP CIE 1, 2 and 3 from NotesCSBS. Cite each paper and identify repeated topics.";

function CopyText({test=false}:{test?:boolean}){
  const [state,setState]=useState<"ready"|"copied"|"manual">("ready");
  const [show,setShow]=useState(false);
  const text=test?question:instruction.trim();
  async function copy(){
    try{
      await navigator.clipboard.writeText(text);
      setState("copied");
    }catch{
      setShow(true);
      setState("manual");
    }
  }
  return <div className="space-y-2">
    {test&&<blockquote className="study-quote">{question}</blockquote>}
    <div className="flex gap-4 items-center flex-wrap">
      <button type="button" className="study-open" onClick={copy}>{state==="copied"?<Check/>:<Copy/>}{test?"Copy test question":"Copy setup prompt"}</button>
      {!test&&<button type="button" className="text-primary underline text-sm py-2" aria-expanded={show} onClick={()=>setShow(!show)}>{show?"Hide prompt":"Read prompt"}</button>}
    </div>
    <p className="text-sm text-primary empty:hidden" role="status">{state==="manual"?"Select the text below and copy it manually.":state==="copied"?(test?"Question copied. Paste it in your study chat.":"Prompt copied. Complete step 2 before copying the test question."):""}</p>
    {show&&<textarea aria-label={test?"Test question":"Reusable Notes CSBS instruction"} rows={test?3:8} readOnly value={text} onFocus={e=>e.currentTarget.select()}/>}
  </div>
}

export function StudyShortcut({chat,choose}:{chat:ChatName;choose:(name:ChatName)=>void}){
  const [mobile,setMobile]=useState(()=>window.matchMedia("(max-width: 760px)").matches);
  const guide=guides[chat];
  return <section id="setup" aria-label="Notes CSBS setup guide" className="mb-8 scroll-mt-24">
    <div className="study-intro">
      <div>
        <p className="study-overline">Study with AI / Setup guide</p>
        <h1>Just say <span>“from NotesCSBS”</span></h1>
        <p>Choose your app and use the same prompt for notes, labs, syllabi and past papers.</p>
      </div>
    </div>
    <div role="group" aria-label="Choose your AI app" className="study-switch study-apps mb-4">
      {(Object.keys(guides) as ChatName[]).map(name=><button key={name} aria-pressed={name===chat} onClick={()=>choose(name)}>{name}</button>)}
    </div>
    <div key={chat} className="study-composer setup-steps">
      <section>
        <h2>Copy the shared prompt</h2>
        <p>This shortcut uses web access or an existing Notes CSBS connector. It doesn’t install a plugin.</p>
        <CopyText/>
      </section>
      <section>
        <h2>Set up {chat}</h2>
        <div role="group" aria-label="Device" className="study-switch w-fit my-3">
          <button aria-pressed={mobile} onClick={()=>setMobile(true)}>Mobile app</button>
          <button aria-pressed={!mobile} onClick={()=>setMobile(false)}>Web browser</button>
        </div>
        <ol className="list-decimal pl-5 space-y-2">
          {[...(mobile?guide.mobile:guide.web),guide.save].map(step=><li key={step}>{step}</li>)}
        </ol>
        <div className="flex gap-4 items-center flex-wrap mt-4">
          <OpenChat name={chat}/>
          <a className="inline-flex items-center gap-1 text-sm text-primary underline" href={guide.help} target="_blank" rel="noreferrer">{chat} help <ExternalLink size={14}/></a>
        </div>
      </section>
      <section>
        <h2>Test your setup</h2>
        <p>{chat==="Grok"||chat==="Copilot"?"Send this in the conversation where you set up the prompt.":chat==="Perplexity"?"Ask this inside your Notes CSBS project.":"Start a new chat in the same "+chat+" account and send this question."}</p>
        <CopyText test/>
        <p><strong>Check the answer.</strong> Open the citations and compare them with the <a href="/ask/erp/cie" target="_blank" rel="noreferrer" className="text-primary underline">three ERP papers</a>. A reply saying “connected” alone doesn’t verify access.</p>
        <details><summary className="cursor-pointer font-semibold py-2">Missing sources or settings?</summary>
          <p>Check that instructions are enabled and turn on web search if available. If your account lacks saved instructions, paste the step 1 text into a chat and keep using that conversation. If the chat cannot read links, open the message option below to include the source text.</p>
        </details>
      </section>
    </div>
  </section>
}
