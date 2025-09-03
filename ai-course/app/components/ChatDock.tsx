"use client";
import { useState } from "react";

export default function ChatDock({ contextSlide }:{contextSlide:string}) {
  const [msgs,setMsgs]=useState<{role:"user"|"assistant",content:string}[]>([]);
  const [input,setInput]=useState("");

  async function ask(){
    const res = await fetch("/api/chat",{ method:"POST", body: JSON.stringify({
      messages:[...msgs, {role:"user", content:`[slide=${contextSlide}] ${input}`}]
    })});
    const reader = res.body!.getReader(); const dec=new TextDecoder();
    let buf=""; let reply="";
    while(true){
      const {value,done}=await reader.read(); if(done) break;
      buf += dec.decode(value,{stream:true});
      for(const line of buf.split("\n")){
        if(line.startsWith("data: ")){
          const ev = JSON.parse(line.slice(6));
          if(ev.type==="response.output_text.delta"){ reply += ev.delta; }
        }
      }
    }
    setMsgs(m=>[...m, {role:"assistant", content: reply}]);
    setInput("");
  }

  return (
    <div className="border rounded-2xl p-3 h-full flex flex-col">
      <div className="font-semibold mb-2">Ask the TA</div>
      <div className="flex-1 overflow-auto space-y-2">
        {msgs.map((m,i)=> (
          <div key={i} className={m.role==="user"?"text-right":""}>
            <div className={"inline-block px-3 py-2 rounded-xl "+(m.role==="user"?"bg-blue-100":"bg-gray-100")}>{m.content}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input className="flex-1 border rounded-xl px-3 py-2" value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask about this slide…"/>
        <button onClick={ask} className="px-4 py-2 rounded-xl bg-black text-white">Send</button>
      </div>
    </div>
  );
}
