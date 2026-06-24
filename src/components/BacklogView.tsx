import { useState } from "react";
import { Lightbulb, Plus, Trash2, FolderPlus, Pencil, Check, X, FolderInput } from "lucide-react";
import type { State, BacklogFolder } from "../types";
import { TAGS, uid } from "../types";

const ICE_TAGS = ["tech", "stats"];

export default function BacklogView({ state, setState }: {
  state: State; setState: (fn: (s: State) => State) => void;
}) {
  const folders = state.backlog;
  const [activeId, setActiveId] = useState<string>(folders[0]?.id ?? "");
  const [text, setText] = useState("");
  const [tag, setTag] = useState(TAGS[0]);
  const [newFolder, setNewFolder] = useState("");
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameVal, setRenameVal] = useState("");
  const [moveId, setMoveId] = useState<string | null>(null);

  // resolve the active folder, falling back to the first if the selection vanished
  const active = folders.find((f) => f.id === activeId) ?? folders[0] ?? null;

  const mapFolders = (fn: (f: BacklogFolder) => BacklogFolder) =>
    setState((s) => ({ ...s, backlog: s.backlog.map(fn) }));

  const addItem = () => {
    if (!text.trim() || !active) return;
    const idea = { id: uid(), text: text.trim(), tag };
    mapFolders((f) => f.id === active.id ? { ...f, ideas: [idea, ...f.ideas] } : f);
    setText("");
  };

  const delItem = (id: string) =>
    mapFolders((f) => f.id === active!.id ? { ...f, ideas: f.ideas.filter((i) => i.id !== id) } : f);

  const moveItem = (ideaId: string, toFolderId: string) => {
    if (!active || toFolderId === active.id) { setMoveId(null); return; }
    const idea = active.ideas.find((i) => i.id === ideaId);
    if (!idea) return;
    setState((s) => ({
      ...s,
      backlog: s.backlog.map((f) => {
        if (f.id === active.id) return { ...f, ideas: f.ideas.filter((i) => i.id !== ideaId) };
        if (f.id === toFolderId) return { ...f, ideas: [idea, ...f.ideas] };
        return f;
      }),
    }));
    setMoveId(null);
  };

  const createFolder = () => {
    const name = newFolder.trim();
    if (!name) return;
    const id = uid();
    setState((s) => ({ ...s, backlog: [...s.backlog, { id, name, ideas: [] }] }));
    setActiveId(id);
    setNewFolder("");
    setAdding(false);
  };

  const renameFolder = () => {
    const name = renameVal.trim();
    if (!name || !active) { setRenaming(false); return; }
    mapFolders((f) => f.id === active.id ? { ...f, name } : f);
    setRenaming(false);
  };

  const deleteFolder = () => {
    if (!active) return;
    if (!confirm(`Delete the "${active.name}" folder and its ${active.ideas.length} idea(s)?`)) return;
    const rest = folders.filter((f) => f.id !== active.id);
    setState((s) => ({ ...s, backlog: rest }));
    setActiveId(rest[0]?.id ?? "");
  };

  return (
    <div className="panel">
      <div className="ph"><Lightbulb /> Backlog — folders for every corner of the grind</div>

      {/* folder bar */}
      <div className="folderbar">
        {folders.map((f) => (
          <button key={f.id} className={"folder-pill" + (active?.id === f.id ? " on" : "")}
            onClick={() => { setActiveId(f.id); setRenaming(false); setMoveId(null); }}>
            {f.name} <span className="fct">{f.ideas.length}</span>
          </button>
        ))}
        {adding ? (
          <span className="folder-new">
            <input type="text" autoFocus placeholder="Folder name" value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" ? createFolder() : e.key === "Escape" && setAdding(false)} />
            <button className="iconbtn" onClick={createFolder} aria-label="Create folder"><Check /></button>
            <button className="iconbtn" onClick={() => { setAdding(false); setNewFolder(""); }} aria-label="Cancel"><X /></button>
          </span>
        ) : (
          <button className="folder-pill add" onClick={() => setAdding(true)}><FolderPlus /> New folder</button>
        )}
      </div>

      {!active ? (
        <div className="empty">No folders yet. Create one to start parking ideas.</div>
      ) : (
        <>
          {/* active-folder controls */}
          <div className="folder-head">
            {renaming ? (
              <span className="folder-new">
                <input type="text" autoFocus value={renameVal}
                  onChange={(e) => setRenameVal(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" ? renameFolder() : e.key === "Escape" && setRenaming(false)} />
                <button className="iconbtn" onClick={renameFolder} aria-label="Save name"><Check /></button>
                <button className="iconbtn" onClick={() => setRenaming(false)} aria-label="Cancel"><X /></button>
              </span>
            ) : (
              <>
                <span className="folder-title">{active.name}</span>
                <button className="iconbtn" aria-label="Rename folder"
                  onClick={() => { setRenameVal(active.name); setRenaming(true); }}><Pencil /></button>
                <button className="iconbtn" aria-label="Delete folder" onClick={deleteFolder}><Trash2 /></button>
              </>
            )}
          </div>

          <div className="addrow">
            <input type="text" placeholder={`Add an idea to ${active.name}…`} value={text}
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addItem()} />
            <select value={tag} onChange={(e) => setTag(e.target.value)}>
              {TAGS.map((t) => <option key={t}>{t}</option>)}
            </select>
            <button className="btn" onClick={addItem}><Plus /> Park</button>
          </div>

          {active.ideas.length === 0 && (
            <div className="empty">Nothing parked in {active.name} yet. Drop the first idea.</div>
          )}
          <div className="blist">
            {active.ideas.map((b) => (
              <div className="chip" key={b.id}>
                <span className={"tag" + (ICE_TAGS.includes(b.tag) ? " ice" : "")}>{b.tag}</span>
                <span style={{ flex: 1 }}>{b.text}</span>
                {moveId === b.id ? (
                  <select className="move-select" autoFocus defaultValue=""
                    onChange={(e) => moveItem(b.id, e.target.value)}
                    onBlur={() => setMoveId(null)}>
                    <option value="" disabled>Move to…</option>
                    {folders.filter((f) => f.id !== active.id).map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                ) : (
                  <button className="iconbtn" aria-label="Move to folder"
                    disabled={folders.length < 2} onClick={() => setMoveId(b.id)}><FolderInput /></button>
                )}
                <button className="iconbtn" aria-label="Delete idea" onClick={() => delItem(b.id)}><Trash2 /></button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
