"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/contexts/AdminContext";
import { useCatalog } from "@/contexts/useCatalog";
import { wordCount } from "@/lib/stories";

const blank = {
  title:"", author:"", category:"fiction", body:"", alt:"", by:"", source:"",
  year:"", url:"", photo:"", width:"", height:"", language:"", translator:"",
  translatedTitle:"", translatedBody:"",
};
const languages = {es:"Spanish",de:"German",fr:"French",it:"Italian",pt:"Portuguese",
  "zh-CN":"Chinese",ja:"Japanese",ko:"Korean",ar:"Arabic",hi:"Hindi",ru:"Russian"};
const labels = { draft:"Draft", pending:"In review", returned:"Changes requested", published:"Published" };

async function call(client, action, args = {}) {
  const { data, error } = await client.rpc("writer_workspace", {action,args});
  if (!error && action === "get" && data?.content?.photo?.startsWith("photos/")) {
    const file = await client.storage.from("story-photos").download(data.content.photo);
    if (file.error) throw Error("Could not open this photograph. Please reopen the story.");
    // Keep the existing draft editor and save validation working with JPEG data.
    data.content.photo = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = () => reject(Error("Could not read this photograph."));
      reader.readAsDataURL(file.data);
    });
  }
  if (!error) return data;
  if (error.code === "42501") throw Error("Access has changed. Refresh this page.");
  if (error.message === "writer_revoked") throw Error("This writer no longer has access. Return the story instead.");
  if (error.message === "stale_revision") throw Error("This story has changed. Reopen it before continuing.");
  if (error.message === "word_count_required") throw Error("The English story must be exactly 1,000 words before submission.");
  if (error.message === "missing_fields") throw Error("Add a title, byline, story, photograph, alt text and photo credits before submitting.");
  if (error.message === "missing_translation") throw Error("Complete all four translation fields or leave them empty.");
  throw Error("Could not complete this action. Check your fields and access, then try again.");
}

async function prepare(file) {
  if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 15*1024*1024)
    throw Error("Choose a JPEG, PNG or WebP file under 15 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for (const quality of [.91,.82,.68,.5]) {
      const photo = canvas.toDataURL("image/jpeg",quality).split(",")[1];
      if (photo && photo.length <= 2000000)
        return { photo, width:String(canvas.width), height:String(canvas.height) };
    }
    throw Error("Choose a smaller image.");
  } finally { bitmap.close(); }
}

function Photograph({ item }) {
  if (!item.photo) return null;
  return <Image className="proof-photo" unoptimized src={"data:image/jpeg;base64," + (item.photo.startsWith("photos/") ? item.previewPhoto : item.photo)}
    width={Number(item.width)} height={Number(item.height)} alt={item.alt || "Story photograph"} />;
}

function Proof({ item }) {
  return <article className="proof">
    <Photograph item={item} />
    <small>{[item.by,item.source,item.year].filter(Boolean).join(" · ")}</small>
    {item.url && <p>{item.url}</p>}
    <h2 dir="auto">{item.title}</h2>
    <p>{item.author} · {item.category} · {wordCount(item.body)} words</p>
    <div className="proof-text" dir="auto">{item.body}</div>
    {item.language && <>
      <h3 dir="auto">{item.translatedTitle}</h3>
      <p>{languages[item.language]} · {item.translator}</p>
      <div className="proof-text" dir="auto">{item.translatedBody}</div>
    </>}
  </article>;
}

function useDesk(editor) {
  const { supabase } = useAuth();
  const [lists, setLists] = useState(null);
  const [message, notify] = useState("");
  const [busy, lock] = useState(false);
  const [version, reload] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all(editor ? [call(supabase,"queue"),call(supabase,"members")] : [call(supabase,"mine")])
      .then(([stories,members]) => { if (active) setLists({stories,members}); })
      .catch(e => { if (active) notify(e.message); });
    return () => { active = false; };
  }, [editor,supabase,version]);
  async function run(task) {
    if (busy) return;
    lock(true);
    notify("");
    try { await task(); }
    catch (e) { notify(e.message); }
    finally { lock(false); }
  }
  return {lists,busy,run,notify,refresh:()=>reload(v=>v+1),
    request:(action,args)=>call(supabase,action,args),
    status:<p className="desk-status" role="status">{busy ? "Working…" : message}</p>};
}

export function WriterDesk() {
  const { user } = useAuth();
  const { canWrite, adminReady } = useAdmin();
  if (!adminReady) return <p>Checking writer access…</p>;
  if (!canWrite || !user) return <p>Writer access required.</p>;
  return <Manuscripts key={user.id} />;
}

function Manuscripts() {
  const catalog = useCatalog();
  const { lists, busy, run, request, notify, refresh, status } = useDesk(false);
  const [doc, select] = useState(null);
  const [preview, show] = useState(false);
  const [dirty, change] = useState(false);
  const item = doc?.content;
  const words = wordCount(item?.body);
  const difference = 1000 - words;
  const guidance = difference === 0 ? "Your story meets the 1,000-word requirement." :
    `${difference > 0 ? "Add" : "Remove"} ${Math.abs(difference).toLocaleString("en-US")} ${Math.abs(difference) === 1 ? "word" : "words"} to reach 1,000 before submitting. You can save a draft at any length.`;
  const locked = ["pending","published"].includes(doc?.state);
  useEffect(() => {
    if (!dirty) return;
    function warn(e) { e.preventDefault(); e.returnValue = ""; }
    window.addEventListener("beforeunload",warn);
    return () => window.removeEventListener("beforeunload",warn);
  },[dirty]);

  function edit(values) {
    change(true);
    select(old => ({...old,content:{...old.content,...values}}));
  }
  
  function save(submit) {
    if (submit && difference !== 0) return notify(guidance);
    if (!item.title.trim()) return notify("Give your draft a title first.");
    if (item.url && !/^https:\/\/\S+$/.test(item.url)) return notify("Use an HTTPS photo credit URL.");
    if (item.year && !/^\d{4}$/.test(item.year)) return notify("Enter a four-digit year.");
    run(async()=>{
      const updated = await request("save",{id:doc.id, revision:doc.revision, content:item, submit});
      select({...doc,...updated});
      change(false);
      if (submit) show(true);
      notify(submit ? "Submitted. An administrator must approve this story before publication." : "Draft saved.");
      refresh();
    });
  }
  return <section className="desk" lang="en" dir="ltr" translate="no">
    <small>A PICTURE IS WORTH 1000 WORDS</small>
    <h1>Writer’s desk</h1>
    {!doc ? <>
      <p>Pair a photograph with a story. Your drafts are private until you send them for review. Deleting your account removes unpublished drafts and submissions. Published stories keep their byline.</p>
      <button disabled={busy} onClick={()=>{select({content:blank});notify("");}}>New story</button>
      {status}
      <h2>My stories</h2>
      {lists?.stories.length===0 && <p>Your saved drafts and submissions will appear here.</p>}
      {lists?.stories.map(row=><button key={row.id} className="desk-row" disabled={busy}
        onClick={()=>run(async()=>select(await request("get",{id:row.id})))}>
        <strong>{row.title}</strong><small>{labels[row.state]}</small></button>)}
    </> : <>
      <div className="desk-tools">
        <button disabled={busy} onClick={()=>{
          if (dirty && !confirm("Discard unsaved changes?")) return;
          select(null);change(false);show(false);notify("");refresh();
        }}>← My stories</button>
        {!locked && <button disabled={busy} onClick={()=>show(!preview)}>{preview?"Edit":"Preview"}</button>}
        <span>{words.toLocaleString("en-US")} / 1,000 words</span>
      </div>
      {doc.feedback && <p className="feedback">Editor’s note · {doc.feedback}</p>}
      {locked && <h2>{labels[doc.state]}</h2>}
      {doc.slug && <Link href={"/stories/"+(catalog.find(entry=>entry.file===doc.slug)?.slug ?? doc.slug)}>Read published story →</Link>}
      {locked || preview ? <Proof item={item} /> : <StoryFields {...{item,edit,busy,run}} />}
      {!locked && <>
        <p id="submission-length">{guidance}</p>
        <p>Only submit writing and photographs you have permission to publish. Submissions are locked during review.</p>
        <div className="desk-tools">
          <button disabled={busy} onClick={()=>save(false)}>Save draft</button>
          <button className="primary" aria-describedby="submission-length" disabled={busy || difference !== 0} onClick={()=>save(true)}>Submit for review</button>
        </div>
      </>}
      {status}
    </>}
  </section>;
}

export function EditorialDesk() {
  const {lists, busy, run, request, notify, refresh, status} = useDesk(true);
  const [doc, select] = useState(null);
  const [feedback, note] = useState("");
  const [query, search] = useState("");
  const members = lists?.members.filter(m=>m.name.toLowerCase().includes(query.toLowerCase()));
  function decide(action) {
    if (action==="approve" && !confirm("Publish this story and photograph publicly now?")) return;
    run(async()=>{
      const result=await request(action,{id:doc.id, revision:doc.revision, feedback});
      if (result.slug) window.dispatchEvent(new Event("publication"));
      select(null);note("");refresh();
      notify(result.slug ? "Published. View the story in the gallery." : "Returned to the writer.");
    });
  }
  return <section className="desk" dir="ltr" lang="en" translate="no">
    <div className="desk-tools"><h2>Story review</h2><Link href="/write">Writer’s desk →</Link>
      <button disabled={busy} onClick={refresh}>Refresh</button></div>
    {!doc ? <>
      {lists?.stories.length===0 && <p>No stories waiting for review.</p>}
      {lists?.stories.map(row=><button className="desk-row" key={row.id} disabled={busy}
        onClick={()=>run(async()=>select(await request("get",{id:row.id})))}>
        <strong>{row.title}</strong><span>{row.author} · Review →</span></button>)}
      <PublishedEditor />
      <details><summary>Writer permissions</summary>
        <p>Admins can always write. Grant access only to a verified account.</p>
        <label>Find a reader<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
        {members?.map(m=><div className="desk-row" key={m.id}>
          <span><bdi>{m.name}</bdi><br/><small>{m.id}</small></span>
          {m.admin ? <strong>Admin</strong> : <button disabled={busy} onClick={()=>{
            if (!confirm((m.writer?"Revoke":"Grant")+" writer access for "+m.name+"?")) return;
            run(async()=>{
              await request(m.writer?"revoke":"grant",{id:m.id,name:m.name});
              notify(m.writer?"Writer access revoked.":"Writer access granted.");refresh();
            });
          }}>{m.writer?"Revoke writer":"Grant writer"}</button>}
        </div>)}
      </details>
    </> : <>
      <button disabled={busy} onClick={()=>{select(null);note("");}}>← Review queue</button>
      <p>Submitted by <bdi>{doc.submitter}</bdi></p>
      <Proof item={doc.content}/>
      <p>Image description · {doc.content.alt}</p>
      <label>Note to the writer<textarea rows={3} maxLength={1500} value={feedback} onChange={e=>note(e.target.value)}/></label>
      <div className="desk-tools">
        <button disabled={busy || !feedback.trim()} onClick={()=>decide("return")}>Return for edits</button>
        <button disabled={busy} className="primary" onClick={()=>decide("approve")}>Approve and publish</button>
      </div>
    </>}
    {status}
  </section>;
}

function StoryFields({item,edit,busy,run}) {
  function field(key,label,opts={}) {
    const {rows,...rest} = opts;
    const Control = rows ? "textarea" : "input";
    return <label>{label}
      <Control dir="auto" rows={rows} maxLength={rows ? 80000 : 160}
        value={item[key]} onChange={e=>edit({[key]:e.target.value})} {...rest} />
    </label>;
  }
  return <fieldset disabled={busy}>
        {field("title","Story title")}
        <div className="desk-pair">
          {field("author","Author or pen name")}
          <label>Category<select value={item.category} onChange={e=>edit({category:e.target.value})}>
            <option value="fiction">Fiction</option><option value="nonfiction">Nonfiction</option>
          </select></label>
        </div>
        <h2>Photograph</h2>
        <Photograph item={item} />
        <label>Upload a photograph · JPEG, PNG or WebP under 15 MB
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
            const file=e.target.files[0];
            if (file) run(async()=>edit(await prepare(file)));
          }} /></label>
        {field("alt","Describe the image for screen readers",{maxLength:500})}
        <div className="desk-pair">{field("by","Photographer")}{field("source","Source")}</div>
        <div className="desk-pair">{field("year","Year (optional)",{maxLength:4})}{field("url","Credit URL (optional)",{maxLength:500})}</div>
        <h2>Story</h2>
        {field("body","Separate paragraphs with a blank line.",{rows:14})}
        <details open={Boolean(item.language)}><summary>Add a translation (optional)</summary>
          <label>Language<select value={item.language} onChange={e=>edit({language:e.target.value})}>
            <option value="">Choose a language</option>
            {Object.entries(languages).map(([key,name])=><option key={key} value={key}>{name}</option>)}
          </select></label>
          {field("translator","Translator")}{field("translatedTitle","Translated title")}
          {field("translatedBody","Translated story",{rows:10})}
        </details>
      </fieldset>;
}

function PublishedEditor() {
  const {supabase} = useAuth();
  const [rows,list] = useState([]);
  const [doc,select] = useState(null);
  const [older,preview] = useState(null);
  const words = wordCount(doc?.content.body);
  const previousWords = wordCount(older?.item.body);
  const remaining = Math.abs(1000 - words);
  const [busy,lock] = useState(false);
  const [message,notify] = useState("");
  const [dirty,change] = useState(false);
  useEffect(()=>{
    if (!dirty) return;
    function warn(e) { e.preventDefault(); e.returnValue=""; }
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  async function request(action,args={}) {
    const {data,error} = await supabase.rpc("published_editor",{action,args});
    if (!error) return data;
    const errors={
      word_count_required:"Publishing requires exactly 1,000 words in the English story.",
      stale_revision:"Another administrator changed the story. Reopen it before editing.",
      transfer_pending:"The photograph is still transferring. Try again in a minute.",
      unchanged:"This version is already live.",
      invalid_content:"Check the title, year and HTTPS credit URL.",
      missing_fields:"Complete the title, byline, story, photograph description and credits.",
      missing_translation:"Complete all translation fields or clear them all."
    };
    throw Error(errors[error.message] || "Could not complete this action. Check your permissions and try again.");
  }
  async function run(task) {
    if (busy) return;
    lock(true); notify("");
    try { await task(); } catch(e) { notify(e.message); } finally { lock(false); }
  }
  async function withPhoto(item) {
    if (!item.photo.startsWith("photos/")) return item;
    const result=await supabase.storage.from("story-photos").download(item.photo);
    if (result.error) throw Error("Could not load the photograph.");
    const previewPhoto=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(",")[1]);
      reader.onerror=()=>reject(Error("Could not read photograph."));
      reader.readAsDataURL(result.data);
    });
    return {...item,previewPhoto};
  }
  async function open(id) {
    const record=await request("open",{id});
    select({...record,content:await withPhoto(record.content)});
    change(false); preview(null);
  }
  function edit(values) {
    change(true);
    select({...doc,content:{...doc.content,...values}});
  }
  function publish(version) {
    if ((version == null ? words : previousWords) !== 1000) {
      return notify("Publishing requires exactly 1,000 words in the English story.");
    }
    if (!confirm(version ? "Restore this revision publicly? Unsaved edits will be discarded." : "Publish these changes now? The current version will be kept in history.")) return;
    run(async()=>{
      const {id,revision}=doc;
      const content={...doc.content};
      delete content.previewPhoto;
      await request(version?"restore":"edit",version?{id,revision,version}:{id,revision,content});
      change(false); preview(null); select(null);
      window.dispatchEvent(new Event("publication"));
      list(await request("list"));
      notify(version?"Revision restored.":"Changes published.");
    });
  }
  return <details onToggle={e=>{if (e.currentTarget.open && !doc) run(async()=>list(await request("list")));}}>
    <summary>Published stories</summary>
    {!doc ? rows.map(row=><button key={row.id} className="desk-row" disabled={busy} onClick={()=>run(()=>open(row.id))}>
      <strong>{row.number} · {row.title}</strong><span>Edit &amp; history →</span>
    </button>) : <>
      <button disabled={busy} onClick={()=>{if (!dirty||confirm("Discard unsaved changes?")) {select(null);change(false);preview(null);notify("");}}}>← Published stories</button>
      <h2>{doc.content.title}</h2>
      <p>Live revision {doc.revision} · The story URL stays the same when you edit the title.</p>
      <details><summary>Revision history ({doc.versions.length})</summary>
        {!doc.versions.length && <p>The current version will appear here after your first edit.</p>}
        {doc.versions.map(v=><button disabled={busy} key={v.revision} className="desk-row" onClick={()=>run(async()=>{
          const item=await request("preview",{id:doc.id,version:v.revision});
          preview({version:v.revision,item:await withPhoto(item)});
        })}>Revision {v.revision} · {v.title} · Archived {new Date(v.date).toLocaleString()}</button>)}
        {older && <>
          <h3>Revision {older.version}</h3><Proof item={older.item}/>
          {previousWords !== 1000 && <p>This revision cannot be restored because the English story must contain exactly 1,000 words.</p>}
          <button disabled={busy || previousWords !== 1000} onClick={()=>publish(older.version)}>Restore revision {older.version}</button>
          <button disabled={busy} onClick={()=>preview(null)}>Close preview</button>
        </>}
      </details>
      <StoryFields item={doc.content} {...{busy,run,edit}} />
      <details><summary>Preview changes</summary><Proof item={doc.content}/></details>
      <p id="publish-length">
        {words.toLocaleString("en-US")} / 1,000 words
        {remaining > 0 && ` · ${words < 1000 ? "Add" : "Remove"} ${remaining.toLocaleString("en-US")} ${remaining === 1 ? "word" : "words"} before publishing.`}
      </p>
      <button className="primary" aria-describedby="publish-length" disabled={busy || !dirty || words !== 1000} onClick={()=>publish()}>Publish changes</button>
    </>}
    <p role="status" className="desk-status">{busy?"Working…":message}</p>
  </details>;
}
