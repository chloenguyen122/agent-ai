"use client";
import { useEffect, useRef, useState } from "react";
import ChatDock from "../components/ChatDock";

function AudioController({ slideId }:{slideId:string}){
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(()=>{
    const a = ref.current!;
    const base = `/audio/${slideId}-01.mp3`; // first chunk per slide
    a.src = base; a.load();
    a.play().catch(()=>{});
  },[slideId]);
  return <audio ref={ref} controls className="w-full" />;
}

export default function Player(){
  const [slideId, setSlideId] = useState("s01");
  return (
    <div className="h-screen grid grid-cols-4 gap-4 p-4">
      <div className="col-span-3 relative rounded-2xl overflow-hidden shadow">
        <iframe src="/course_export/index.html" className="w-full h-full"/>
        <div className="absolute bottom-2 left-2 right-2 bg-white/80 backdrop-blur p-3 rounded-xl">
          <AudioController slideId={slideId}/>
        </div>
      </div>
      <div className="col-span-1">
        <ChatDock contextSlide={slideId}/>
      </div>
    </div>
  );
}
