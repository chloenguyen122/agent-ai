import { NextRequest } from "next/server";

export const runtime = "edge";

export async function POST(req: NextRequest) {
  const { messages } = await req.json();
  const r = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      input: [
        { role: "system", content: [{ type:"input_text", text: "You are the course TA. Be concise. Cite slide numbers if present in tags like [slide=s01]." }] },
        ...messages.map((m:any)=>({ role:m.role, content:[{type:"input_text", text:m.content}]}))
      ],
      stream: true
    }),
  });
  return new Response(r.body, { headers: { "Content-Type": "text/event-stream", "Cache-Control":"no-cache" }});
}
