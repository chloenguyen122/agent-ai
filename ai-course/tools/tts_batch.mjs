import fs from "node:fs";import fetch from "node-fetch";
const API="https://api.elevenlabs.io/v1";const KEY=process.env.ELEVENLABS_API_KEY;const VOICE=process.env.VOICE_ID;
const MODEL=process.env.ELEVEN_MODEL_ID||"eleven_multilingual_v2";
const items=JSON.parse(fs.readFileSync("build/narration.json","utf8"));fs.mkdirSync("public/audio",{recursive:true});
const toTS=s=>{const ms=Math.round(s*1000);const h=String(Math.floor(ms/3600000)).padStart(2,"0");
const m=String(Math.floor(ms%3600000/60000)).padStart(2,"0");const sec=String(Math.floor(ms%60000/1000)).padStart(2,"0");
const msec=String(ms%1000).padStart(3,"0");return `${h}:${m}:${sec}.${msec}`;};
function charAlignToVTT(chars,raw){let i=1,v="WEBVTT\n\n",cur=null;const push=w=>{if(!w.text.trim())return;
v+=`${i++}\n${toTS(w.start)} --> ${toTS(w.end)}\n${w.text.trim()}\n\n`;};for(let j=0;j<chars.length;j++){const c=raw[j]??" ";
const {start,end}=chars[j];if(!cur){cur={start,end,text:""};}cur.end=end;cur.text+=c;if(/\s/.test(c)||j===chars.length-1){push(cur);cur=null;}}return v;}
async function gen({slideId,idx,text}){const url=`${API}/text-to-speech/${VOICE}/stream/with-timestamps?output_format=mp3_44100_128`;
const res=await fetch(url,{method:"POST",headers:{"xi-api-key":KEY,"Content-Type":"application/json"},body:JSON.stringify({text,model_id:MODEL})});
if(!res.ok)throw new Error("ElevenLabs: "+res.status);const dec=new TextDecoder();let buf="";const parts=[];let align=null;
for await(const chunk of res.body){buf+=dec.decode(chunk,{stream:true});let lines=buf.split("\n");buf=lines.pop();
for(const line of lines){if(!line.trim())continue;const obj=JSON.parse(line);if(obj.audio_base64)parts.push(obj.audio_base64);
if(obj.alignment?.characters)align=obj.alignment.characters;}}const base=`public/audio/${slideId}-${String(idx).padStart(2,"0")}`;
fs.writeFileSync(`${base}.mp3`,Buffer.from(parts.join(""),"base64"));if(align)fs.writeFileSync(`${base}.vtt`,charAlignToVTT(align,text));
console.log("✓",base);}for(const it of items){await gen(it);}