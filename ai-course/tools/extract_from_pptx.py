import zipfile,re,json,os
from xml.etree import ElementTree as ET
SRC="course_export/source.pptx";OUT_YAML="slide_content/slides.yaml";OUT_JSON="build/narration.json";MAX_CHARS=600
ns={"p":"http://schemas.openxmlformats.org/presentationml/2006/main","a":"http://schemas.openxmlformats.org/drawingml/2006/main"}
def extract_slide_text(z,name):
  root=ET.fromstring(z.read(name));lines=[]
  for p in root.findall(".//p:sp",ns):
    for para in p.findall(".//a:p",ns):
      text="".join(t.text or "" for t in para.findall(".//a:t",ns)).strip()
      if text: lines.append(text)
  seen=set();out=[]
  for s in lines:
    if s not in seen: seen.add(s); out.append(s)
  return out
def chunk(text,maxc=MAX_CHARS):
  parts=re.split(r'(?<=[.!?])\s+',text.strip());cur="";res=[]
  for s in parts:
    if not s: continue
    if len(cur)+len(s)+1>maxc:
      if cur: res.append(cur.strip()); cur=s
    else: cur=(cur+" "+s).strip() if cur else s
  if cur: res.append(cur.strip()); return res
os.makedirs("slide_content",exist_ok=True);os.makedirs("build",exist_ok=True)
with zipfile.ZipFile(SRC) as z:
  names=sorted([n for n in z.namelist() if n.startswith("ppt/slides/slide") and n.endswith(".xml")],
               key=lambda x:int(re.search(r"slide(\d+).xml",x).group(1)))
  slides=[]
  for i,name in enumerate(names,1):
    lines=extract_slide_text(z,name)
    if lines:
      title=lines[0] if len(lines[0])<=120 else f"Slide {i}"
      bullets=lines[1:] if title==lines[0] else lines
    else:
      title,bullets=f"Slide {i}",[]
    slides.append({"id":f"s{i:02d}","title":title,"bullets":bullets})
def esc(s): return s.replace("\\","\\\\").replace('"','\\"')
with open(OUT_YAML,"w",encoding="utf-8") as f:
  f.write("slides:\n")
  for s in slides:
    f.write(f'  - id: {s["id"]}\n'); f.write(f'    title: "{esc(s["title"])}"\n')
    if s["bullets"]:
      f.write('    bullets:\n')
      for b in s["bullets"]:
        f.write(f'      - "{esc(b)}"\n')
items=[]
for s in slides:
  text=(" ".join([s["title"]]+s["bullets"])).strip()
  parts=re.split(r'(?<=[.!?])\s+',text) if text else []
  cur=""
  for part in parts:
    if len(cur)+len(part)+1>MAX_CHARS:
      if cur: items.append({"slideId":s["id"],"idx":len([i for i in items if i["slideId"]==s["id"]])+1,"text":cur.strip(),"notes":""}); cur=part
    else:
      cur=(cur+" "+part).strip() if cur else part
  if cur: items.append({"slideId":s["id"],"idx":len([i for i in items if i["slideId"]==s["id"]])+1,"text":cur.strip(),"notes":""})
with open(OUT_JSON,"w",encoding="utf-8") as f: json.dump(items,f,indent=2,ensure_ascii=False)
print(f"Wrote {OUT_YAML} and {OUT_JSON} ({len(items)} chunks)")