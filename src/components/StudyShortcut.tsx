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
      <button type="button" className="study-open" onClick={copy}>{state==="copied"?<Check/>:<Copy/>}{test?"Copy test question":"Copy one-time instruction"}</button>
      {!test&&<button type="button" className="text-primary underline text-sm py-2" aria-expanded={show} onClick={()=>setShow(!show)}>{show?"Hide instruction":"Read instruction"}</button>}
    </div>
    <p className="text-sm text-primary empty:hidden" role="status">{state==="manual"?"Select the text below and copy it manually.":state==="copied"?(test?"Question copied. Paste it in a new chat.":"Instruction copied. Save it in step 2 before copying the test question."):""}</p>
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
        <p>Set this up once in each app you use. Then ask for notes, labs or past papers directly in your chat.</p>
      </div>
    </div>
    <div role="group" aria-label="Choose your AI app" className="study-switch w-fit mb-4">
      {(Object.keys(guides) as ChatName[]).map(name=><button key={name} aria-pressed={name===chat} onClick={()=>choose(name)}>{name}</button>)}
    </div>
    <div className="study-composer setup-steps">
      <section>
        <h2>Copy the Notes CSBS instruction</h2>
        <p>This shortcut uses web access or an existing Notes CSBS connector. It doesn’t install a plugin.</p>
        <CopyText/>
      </section>
      <section>
        <h2>Save it in {chat}</h2>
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
        <h2>Test it in a new chat</h2>
        <p>Once you’ve saved the instruction, start a new chat in the same {chat} account and send this question.</p>
        <CopyText test/>
        <p><strong>Check the answer.</strong> Open the citations and compare them with the <a href="/ask/erp/cie" target="_blank" rel="noreferrer" className="text-primary underline">three ERP papers</a>. A reply saying “connected” alone doesn’t verify access.</p>
        <details><summary className="cursor-pointer font-semibold py-2">Missing sources or settings?</summary>
          <p>Check that instructions are enabled and turn on web search if available. If your account lacks saved instructions, paste the step 1 text into a chat and keep using that conversation. If the chat cannot read links, use the message option below.</p>
        </details>
      </section>
    </div>
  </section>
}
