"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import {
  Bold,
  CheckSquare,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Moon,
  Pilcrow,
  Quote,
  Save,
  Strikethrough,
  Sun,
  Underline as UnderlineIcon,
} from "lucide-react";

const NOTE_TYPES = ["note", "document", "image", "link", "task"];
const POPUP_WIDTH = 280;
const POPUP_MAX_HEIGHT = 320;
const POPUP_GAP = 8;
const AUTOSAVE_DELAY = 900;

const EMPTY_MENU = {
  open: false,
  type: null,
  query: "",
  range: null,
  items: [],
  selectedIndex: 0,
  position: { top: 0, left: 0 },
};

const EMPTY_BUBBLE = {
  open: false,
  top: 0,
  left: 0,
};

const SLASH_COMMANDS = [
  { id: "paragraph", label: "Text", description: "Plain paragraph", icon: Pilcrow },
  { id: "h1", label: "Heading 1", description: "Large section title", icon: Heading1 },
  { id: "h2", label: "Heading 2", description: "Medium section title", icon: Heading2 },
  { id: "h3", label: "Heading 3", description: "Small section title", icon: Heading3 },
  { id: "bullet", label: "Bullet list", description: "Simple unordered list", icon: List },
  { id: "ordered", label: "Numbered list", description: "Ordered steps", icon: ListOrdered },
  { id: "quote", label: "Quote", description: "Callout or quote block", icon: Quote },
  { id: "code", label: "Code block", description: "Technical snippet", icon: Code },
  { id: "divider", label: "Divider", description: "Horizontal rule", icon: Minus },
  { id: "todo", label: "Todo", description: "Checkbox task", icon: CheckSquare },
];

function getNoteTitle(note) {
  return note?.title?.trim() || "Untitled";
}

function normalizeText(value) {
  return String(value || "").toLowerCase().trim();
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeUrl(value) {
  const trimmed = String(value || "").trim().replace(/[),.;]+$/g, "");
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function linkLabel(url) {
  return normalizeUrl(url).replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function linkifyTextSegment(segment) {
  return segment
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi, (_match, label, url) => {
      const safeUrl = normalizeUrl(url);
      return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
    })
    .replace(/\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<]*)?)/gi, (match) => {
      if (/^href=/i.test(match)) return match;
      const safeUrl = normalizeUrl(match);
      return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(linkLabel(safeUrl))}</a>`;
    });
}

function convertMetadataLinks(content) {
  return String(content || "").replace(
    /Text:\s*["“]?([^"”\n]+)["”]?\s*(?:<br\s*\/?>|\n|\s)+URL:\s*["“]?(https?:\/\/[^"”\s<]+)["”]?/gi,
    (_match, text, url) => `<a href="${normalizeUrl(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`
  );
}

function normalizeEditorContent(content) {
  const value = convertMetadataLinks(content || "");
  if (!value.trim()) return "";

  if (!/<[a-z][\s\S]*>/i.test(value)) {
    return value
      .split(/\n{2,}/)
      .map((block) => `<p>${linkifyTextSegment(escapeHtml(block)).replace(/\n/g, "<br>")}</p>`)
      .join("");
  }

  let inAnchor = false;
  return value
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (!part.startsWith("<")) {
        return inAnchor ? part : linkifyTextSegment(part);
      }

      if (/^<a[\s>]/i.test(part)) inAnchor = true;
      if (/^<\/a>/i.test(part)) inAnchor = false;
      return part;
    })
    .join("");
}

function getTriggerMatch(editor) {
  const { selection } = editor.state;
  if (!selection.empty) return null;

  const { from, $from } = selection;
  const blockStart = from - $from.parentOffset;
  const textBefore = editor.state.doc.textBetween(blockStart, from, "\n", "\n");

  const wikiMatch = textBefore.match(/(?:^|[^\[])\[\[([^\]\n]*)$/);
  if (wikiMatch) {
    const triggerText = wikiMatch[0].startsWith("[[") ? wikiMatch[0] : wikiMatch[0].slice(1);
    return { type: "wiki", query: wikiMatch[1] || "", range: { from: from - triggerText.length, to: from } };
  }

  const mentionMatch = textBefore.match(/(?:^|[\s([{])@([^\s@\[\]]*)$/);
  if (mentionMatch) {
    const triggerText = mentionMatch[0].startsWith("@") ? mentionMatch[0] : mentionMatch[0].slice(1);
    return { type: "mention", query: mentionMatch[1] || "", range: { from: from - triggerText.length, to: from } };
  }

  const slashMatch = textBefore.match(/^\/([a-z0-9]*)$/i);
  if (slashMatch) {
    return { type: "slash", query: slashMatch[1] || "", range: { from: blockStart, to: from } };
  }

  return null;
}

function getPopupPosition(editor) {
  const { from } = editor.state.selection;
  try {
    const coords = editor.view.coordsAtPos(from);
    const left = Math.min(Math.max(POPUP_GAP, coords.left), window.innerWidth - POPUP_WIDTH - POPUP_GAP);
    const below = coords.bottom + POPUP_GAP;
    const above = coords.top - POPUP_MAX_HEIGHT - POPUP_GAP;
    return {
      top: below + POPUP_MAX_HEIGHT <= window.innerHeight ? below : Math.max(POPUP_GAP, above),
      left,
    };
  } catch {
    return { top: POPUP_GAP, left: POPUP_GAP };
  }
}

function getSelectionBubblePosition(editor) {
  const { from, to } = editor.state.selection;
  try {
    const start = editor.view.coordsAtPos(from);
    const end = editor.view.coordsAtPos(to);
    return {
      open: from !== to,
      top: Math.max(POPUP_GAP, Math.min(start.top, end.top) - 48),
      left: Math.min(Math.max(POPUP_GAP, (start.left + end.right) / 2 - 78), window.innerWidth - 170),
    };
  } catch {
    return EMPTY_BUBBLE;
  }
}

function filterNotes(notes, currentNoteId, query) {
  const normalizedQuery = normalizeText(query);
  return (notes || [])
    .filter((candidate) => candidate.id !== currentNoteId)
    .filter((candidate) => !normalizedQuery || normalizeText(getNoteTitle(candidate)).includes(normalizedQuery))
    .slice(0, 10);
}

function mergeNotesById(...noteLists) {
  const merged = new Map();
  noteLists.flat().forEach((item) => {
    if (item?.id) merged.set(item.id, item);
  });
  return Array.from(merged.values());
}

function filterSlashCommands(query) {
  const normalizedQuery = normalizeText(query);
  return SLASH_COMMANDS.filter((item) => !normalizedQuery || normalizeText(item.label).includes(normalizedQuery)).slice(0, 10);
}

const ToolbarButton = memo(function ToolbarButton({ active, label, icon: Icon, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`note-toolbar-button${active ? " is-active" : ""}`}
    >
      <Icon size={16} />
    </button>
  );
});

const EditorToolbar = memo(function EditorToolbar({ editor, darkMode, onToggleTheme }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!editor) return;
    const update = () => setTick((value) => value + 1);
    editor.on("selectionUpdate", update);
    editor.on("transaction", update);
    return () => {
      editor.off("selectionUpdate", update);
      editor.off("transaction", update);
    };
  }, [editor]);

  const actions = useMemo(() => [
    { label: "Bold", icon: Bold, active: () => editor?.isActive("bold"), run: () => editor?.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, active: () => editor?.isActive("italic"), run: () => editor?.chain().focus().toggleItalic().run() },
    { label: "Underline", icon: UnderlineIcon, active: () => editor?.isActive("underline"), run: () => editor?.chain().focus().toggleUnderline().run() },
    { label: "Strike", icon: Strikethrough, active: () => editor?.isActive("strike"), run: () => editor?.chain().focus().toggleStrike().run() },
    { label: "Heading 1", icon: Heading1, active: () => editor?.isActive("heading", { level: 1 }), run: () => editor?.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "Heading 2", icon: Heading2, active: () => editor?.isActive("heading", { level: 2 }), run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Heading 3", icon: Heading3, active: () => editor?.isActive("heading", { level: 3 }), run: () => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: "Bullet list", icon: List, active: () => editor?.isActive("bulletList"), run: () => editor?.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", icon: ListOrdered, active: () => editor?.isActive("orderedList"), run: () => editor?.chain().focus().toggleOrderedList().run() },
    { label: "Quote", icon: Quote, active: () => editor?.isActive("blockquote"), run: () => editor?.chain().focus().toggleBlockquote().run() },
    { label: "Code block", icon: Code, active: () => editor?.isActive("codeBlock"), run: () => editor?.chain().focus().toggleCodeBlock().run() },
    { label: "Divider", icon: Minus, active: () => false, run: () => editor?.chain().focus().setHorizontalRule().run() },
    { label: "Todo", icon: CheckSquare, active: () => false, run: () => editor?.chain().focus().insertContent('<p data-type="todo"><label><input type="checkbox"> Task</label></p>').run() },
  ], [editor]);

  void tick;

  return (
    <div className="note-editor-toolbar">
      <div className="note-toolbar-group">
        {actions.map((action) => (
          <ToolbarButton key={action.label} label={action.label} icon={action.icon} active={Boolean(action.active())} onClick={action.run} />
        ))}
      </div>
      <button type="button" className="note-toolbar-button" title="Toggle theme" aria-label="Toggle editor theme" onClick={onToggleTheme}>
        {darkMode ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </div>
  );
});

const EditorMetaPanel = memo(function EditorMetaPanel({
  type,
  typeOptions = NOTE_TYPES,
  tags,
  summary,
  relations,
  workspaceId,
  onTypeChange,
  onTagsChange,
  onSummaryChange,
  onOpenNote,
}) {
  return (
    <aside className="note-editor-sidepanel">
      <section className="note-meta-section">
        <div className="note-meta-label">Type</div>
        <select value={type} onChange={(event) => onTypeChange(event.target.value)} className="note-meta-control">
          {typeOptions.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </section>

      <section className="note-meta-section">
        <div className="note-meta-label">Tags</div>
        <input value={tags} placeholder="react, ai, nextjs" onChange={(event) => onTagsChange(event.target.value)} className="note-meta-control" />
      </section>

      <section className="note-meta-section">
        <div className="note-meta-label">Summary</div>
        <textarea value={summary} placeholder="Short summary..." onChange={(event) => onSummaryChange(event.target.value)} className="note-meta-textarea" />
      </section>

      <RelationList title="Connected Notes" empty="No connected notes" relations={relations.outgoing} getNote={(relation) => relation.toMemory || relation.toNote} workspaceId={workspaceId} onOpenNote={onOpenNote} />
      <RelationList title="Mentioned In" empty="No backlinks" relations={relations.incoming} getNote={(relation) => relation.fromMemory || relation.fromNote} workspaceId={workspaceId} onOpenNote={onOpenNote} />
    </aside>
  );
});

const RelationList = memo(function RelationList({ title, empty, relations, getNote, workspaceId, onOpenNote }) {
  return (
    <section className="note-meta-section">
      <div className="note-meta-label">{title}</div>
      <div className="note-relation-list">
        {!relations?.length ? <div className="note-empty-small">{empty}</div> : null}
        {(relations || []).map((relation) => {
          const target = getNote(relation);
          return (
            <button key={relation.id} type="button" className="note-relation-button" onClick={() => target?.id && onOpenNote(workspaceId, target.id)}>
              {target?.title || "Untitled"}
            </button>
          );
        })}
      </div>
    </section>
  );
});

const CommandMenu = memo(function CommandMenu({ menu, onSelect, onHover }) {
  if (!menu.open) return null;
  return createPortal(
    <div id="note-autocomplete-popup" role="listbox" className="note-command-menu" style={{ top: menu.position.top, left: menu.position.left }} onMouseDown={(event) => event.preventDefault()}>
      {menu.items.length ? menu.items.map((item, index) => {
        const Icon = item.icon || Pilcrow;
        return (
          <button
            key={item.id || item.id === 0 ? item.id : item.label}
            type="button"
            role="option"
            aria-selected={menu.selectedIndex === index}
            onMouseEnter={() => onHover(index)}
            onClick={() => onSelect(item)}
            className={`note-command-item${menu.selectedIndex === index ? " is-selected" : ""}`}
          >
            <span className="note-command-icon"><Icon size={15} /></span>
            <span>
              <strong>{item.label || getNoteTitle(item)}</strong>
              {item.description ? <small>{item.description}</small> : null}
            </span>
          </button>
        );
      }) : <div className="note-command-empty">No matches</div>}
    </div>,
    document.body
  );
});

const SelectionBubble = memo(function SelectionBubble({ editor, bubble, onSetLink }) {
  if (!editor || !bubble.open) return null;
  return createPortal(
    <div className="note-selection-bubble" style={{ top: bubble.top, left: bubble.left }} onMouseDown={(event) => event.preventDefault()}>
      <ToolbarButton label="Bold" icon={Bold} active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} />
      <ToolbarButton label="Italic" icon={Italic} active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} />
      <ToolbarButton label="Underline" icon={UnderlineIcon} active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} />
      <ToolbarButton label="Link" icon={LinkIcon} active={editor.isActive("link")} onClick={onSetLink} />
    </div>,
    document.body
  );
});

export default function NoteEditor({ note, notes = [], workspaceId, folderId, typeOptions = NOTE_TYPES }) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [type, setType] = useState("note");
  const [tags, setTags] = useState("");
  const [summary, setSummary] = useState("");
  const [relations, setRelations] = useState({ outgoing: [], incoming: [] });
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [allNotes, setAllNotes] = useState(notes || []);
  const [menu, setMenu] = useState(EMPTY_MENU);
  const [bubble, setBubble] = useState(EMPTY_BUBBLE);
  const [darkMode, setDarkMode] = useState(false);

  const titleRef = useRef("");
  const typeRef = useRef("note");
  const tagsRef = useRef("");
  const summaryRef = useRef("");
  const noteRef = useRef(note);
  const noteIdRef = useRef(note?.id);
  const allNotesRef = useRef(notes || []);
  const menuRef = useRef(EMPTY_MENU);
  const bubbleRef = useRef(EMPTY_BUBBLE);
  const editorRef = useRef(null);
  const editorShellRef = useRef(null);
  const saveTimerRef = useRef(null);
  const metaTimerRef = useRef(null);
  const lastSavedRef = useRef({ title: note?.title || "", content: note?.content || "", type: note?.type || "note", tags: note?.tags || "", summary: note?.summary || "" });

  const editorExtensions = useMemo(() => [
    StarterKit.configure({ codeBlock: { HTMLAttributes: { class: "note-code-block" } } }),
    Underline,
    Link.configure({
      autolink: true,
      linkOnPaste: true,
      openOnClick: false,
      HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
      protocols: ["http", "https"],
    }),
    Placeholder.configure({
      placeholder: ({ node }) => node.type.name === "heading" ? "Heading" : "Press / for commands, or start writing...",
    }),
  ], []);

  const saveNote = useCallback(async (currentTitle, currentContent) => {
    const currentNote = noteRef.current;
    if (!currentNote?.id) return;

    const payload = {
      title: currentTitle || "Untitled",
      content: currentContent,
      type: typeRef.current || "note",
      tags: tagsRef.current,
      summary: summaryRef.current,
      isPinned: currentNote.isPinned,
      isArchived: currentNote.isArchived,
    };

    const comparable = {
      title: payload.title,
      content: payload.content,
      type: payload.type,
      tags: payload.tags,
      summary: payload.summary,
    };

    if (JSON.stringify(comparable) === JSON.stringify(lastSavedRef.current)) return;

    try {
      setSaving(true);
      const response = await fetch(`/api/notes/${currentNote.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Failed to save note");
      lastSavedRef.current = comparable;
      setSavedAt(new Date());
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  }, []);

  const scheduleSave = useCallback((delay = AUTOSAVE_DELAY) => {
    window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const activeEditor = editorRef.current;
      if (activeEditor) saveNote(titleRef.current, activeEditor.getHTML());
    }, delay);
  }, [saveNote]);

  const closeMenu = useCallback(() => setMenu(EMPTY_MENU), []);

  const refreshMenu = useCallback((activeEditor) => {
    if (!activeEditor) return;
    const match = getTriggerMatch(activeEditor);
    if (!match) {
      if (menuRef.current.open) closeMenu();
      return;
    }

    const items = match.type === "slash"
      ? filterSlashCommands(match.query)
      : filterNotes(allNotesRef.current, noteIdRef.current, match.query).map((item) => ({ ...item, label: getNoteTitle(item), description: match.type === "wiki" ? "Link note" : "Mention note", icon: LinkIcon }));

    setMenu((prev) => ({
      open: true,
      type: match.type,
      query: match.query,
      range: match.range,
      items,
      selectedIndex: Math.min(prev.open ? prev.selectedIndex : 0, Math.max(items.length - 1, 0)),
      position: getPopupPosition(activeEditor),
    }));
  }, [closeMenu]);

  const runSlashCommand = useCallback((command) => {
    const activeEditor = editorRef.current;
    const activeMenu = menuRef.current;
    if (!activeEditor || !activeMenu.range) return;

    let chain = activeEditor.chain().focus().deleteRange(activeMenu.range);
    if (command.id === "h1") chain = chain.setNode("heading", { level: 1 });
    if (command.id === "h2") chain = chain.setNode("heading", { level: 2 });
    if (command.id === "h3") chain = chain.setNode("heading", { level: 3 });
    if (command.id === "paragraph") chain = chain.setParagraph();
    if (command.id === "bullet") chain = chain.toggleBulletList();
    if (command.id === "ordered") chain = chain.toggleOrderedList();
    if (command.id === "quote") chain = chain.toggleBlockquote();
    if (command.id === "code") chain = chain.toggleCodeBlock();
    if (command.id === "divider") chain = chain.setHorizontalRule();
    if (command.id === "todo") chain = chain.insertContent('<p data-type="todo"><label><input type="checkbox"> Task</label></p>');
    chain.run();
    closeMenu();
    scheduleSave(150);
  }, [closeMenu, scheduleSave]);

  const insertLinkedNote = useCallback((targetNote) => {
    const activeEditor = editorRef.current;
    const activeMenu = menuRef.current;
    if (!activeEditor || !targetNote || !activeMenu.range) return;

    const linkedTitle = getNoteTitle(targetNote);
    const insertedText = activeMenu.type === "wiki" ? `[[${linkedTitle}]] ` : `@${linkedTitle.replace(/\s+/g, "")} `;
    activeEditor.chain().focus().deleteRange(activeMenu.range).insertContent(insertedText).run();
    closeMenu();
    scheduleSave(150);
  }, [closeMenu, scheduleSave]);

  const selectMenuItem = useCallback((item) => {
    if (menuRef.current.type === "slash") runSlashCommand(item);
    else insertLinkedNote(item);
  }, [insertLinkedNote, runSlashCommand]);

  const moveSelection = useCallback((direction) => {
    setMenu((prev) => {
      if (!prev.open || !prev.items.length) return prev;
      return { ...prev, selectedIndex: (prev.selectedIndex + direction + prev.items.length) % prev.items.length };
    });
  }, []);

  const editor = useEditor({
    extensions: editorExtensions,
    content: normalizeEditorContent(note?.content || ""),
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "notion-editor premium-note-editor", spellcheck: "true" },
      handleKeyDown: (_view, event) => {
        const current = menuRef.current;
        if (!current.open) return false;
        if (event.key === "ArrowDown") {
          event.preventDefault();
          moveSelection(1);
          return true;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          moveSelection(-1);
          return true;
        }
        if (event.key === "Enter" || event.key === "Tab") {
          if (!current.items.length) return false;
          event.preventDefault();
          selectMenuItem(current.items[current.selectedIndex]);
          return true;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          closeMenu();
          return true;
        }
        return false;
      },
      handlePaste: (_view, event) => {
        const pasted = event.clipboardData?.getData("text/plain") || "";
        if (!/\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}/i.test(pasted)) return false;
        return false;
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      window.requestAnimationFrame(() => refreshMenu(activeEditor));
      scheduleSave();
    },
    onSelectionUpdate: ({ editor: activeEditor }) => {
      window.requestAnimationFrame(() => {
        refreshMenu(activeEditor);
        const nextBubble = getSelectionBubblePosition(activeEditor);
        if (
          nextBubble.open !== bubbleRef.current.open ||
          Math.abs(nextBubble.top - bubbleRef.current.top) > 2 ||
          Math.abs(nextBubble.left - bubbleRef.current.left) > 2
        ) {
          setBubble(nextBubble);
        }
      });
    },
    onBlur: () => {
      window.setTimeout(() => {
        const popup = document.getElementById("note-autocomplete-popup");
        if (!popup?.contains(document.activeElement)) closeMenu();
      }, 0);
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    allNotesRef.current = allNotes;
  }, [allNotes]);

  useEffect(() => {
    menuRef.current = menu;
  }, [menu]);

  useEffect(() => {
    bubbleRef.current = bubble;
  }, [bubble]);

  useEffect(() => {
    noteRef.current = note;
    noteIdRef.current = note?.id;
  }, [note]);

  useEffect(() => {
    async function loadNotes() {
      try {
        const scopeWorkspaceId = workspaceId || note?.workspaceId;
        const scopeCollectionId = folderId || note?.collectionId;
        const params = new URLSearchParams();
        if (scopeWorkspaceId) params.set("workspaceId", scopeWorkspaceId);
        if (scopeCollectionId) params.set("collectionId", scopeCollectionId);
        if (!params.toString()) {
          setAllNotes(notes || []);
          return;
        }
        const response = await fetch(`/api/notes?${params.toString()}`, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data?.error || "Failed to load notes");
        setAllNotes(mergeNotesById(notes || [], data || []));
      } catch (error) {
        console.error(error);
        setAllNotes(notes || []);
      }
    }
    loadNotes();
  }, [notes, workspaceId, folderId, note?.workspaceId, note?.collectionId]);

  useEffect(() => {
    if (!note || !editor) return;

    const nextTitle = note.title || "";
    const nextType = note.type || "note";
    const nextTags = Array.isArray(note.tags) ? note.tags.join(", ") : note.tags || "";
    const nextSummary = note.summary || "";
    const nextContent = normalizeEditorContent(note.content || "");

    titleRef.current = nextTitle;
    typeRef.current = nextType;
    tagsRef.current = nextTags;
    summaryRef.current = nextSummary;
    lastSavedRef.current = {
      title: nextTitle || "Untitled",
      content: nextContent,
      type: nextType,
      tags: nextTags,
      summary: nextSummary,
    };

    queueMicrotask(() => {
      setTitle(nextTitle);
      setType(nextType);
      setTags(nextTags);
      setSummary(nextSummary);
      setSavedAt(note.updatedAt ? new Date(note.updatedAt) : null);
      closeMenu();
    });

    if (editor.getHTML() !== nextContent) {
      editor.commands.setContent(nextContent, { emitUpdate: false });
    }

    fetch(`/api/notes/${note.id}/relations`)
      .then((response) => response.json())
      .then((data) => setRelations({ outgoing: data.outgoing || [], incoming: data.incoming || [] }))
      .catch(console.error);
  }, [note, editor, closeMenu]);

  useEffect(() => {
    const reposition = () => {
      if (!menuRef.current.open || !editorRef.current) return;
      window.requestAnimationFrame(() => {
        setMenu((prev) => prev.open ? { ...prev, position: getPopupPosition(editorRef.current) } : prev);
        setBubble((prev) => prev.open ? getSelectionBubblePosition(editorRef.current) : prev);
      });
    };
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(saveTimerRef.current);
      window.clearTimeout(metaTimerRef.current);
    };
  }, []);

  const updateTitle = useCallback((value) => {
    setTitle(value);
    titleRef.current = value;
    scheduleSave();
  }, [scheduleSave]);

  const updateType = useCallback((value) => {
    setType(value);
    typeRef.current = value;
    scheduleSave(250);
  }, [scheduleSave]);

  const updateTags = useCallback((value) => {
    setTags(value);
    tagsRef.current = value;
    window.clearTimeout(metaTimerRef.current);
    metaTimerRef.current = window.setTimeout(() => scheduleSave(0), 450);
  }, [scheduleSave]);

  const updateSummary = useCallback((value) => {
    setSummary(value);
    summaryRef.current = value;
    window.clearTimeout(metaTimerRef.current);
    metaTimerRef.current = window.setTimeout(() => scheduleSave(0), 450);
  }, [scheduleSave]);

  const openNote = useCallback((targetWorkspaceId, targetNoteId) => {
    router.push(`/workspace/${targetWorkspaceId}/memories/note/${targetNoteId}`);
  }, [router]);

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href || "";
    const url = window.prompt("Link URL", previousUrl);
    if (url === null) return;
    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: normalizeUrl(url) }).run();
    scheduleSave(150);
  }, [editor, scheduleSave]);

  if (!editor) return null;

  const savedLabel = saving ? "Saving" : savedAt ? `Saved ${savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Saved";

  return (
    <div className={`note-editor-frame${darkMode ? " is-dark" : ""}`}>
      <div ref={editorShellRef} className="note-editor-main">
        <EditorToolbar editor={editor} darkMode={darkMode} onToggleTheme={() => setDarkMode((value) => !value)} />

        <div className="note-editor-document">
          <div className="note-editor-status"><Save size={13} /> {savedLabel}</div>
          <input value={title} placeholder="Untitled" onChange={(event) => updateTitle(event.target.value)} className="note-title-input" />

          <SelectionBubble editor={editor} bubble={bubble} onSetLink={setLink} />

          <EditorContent editor={editor} />
        </div>

        <CommandMenu menu={menu} onSelect={selectMenuItem} onHover={(index) => setMenu((prev) => ({ ...prev, selectedIndex: index }))} />
      </div>

      <EditorMetaPanel
        type={type}
        typeOptions={typeOptions}
        tags={tags}
        summary={summary}
        relations={relations}
        workspaceId={workspaceId}
        onTypeChange={updateType}
        onTagsChange={updateTags}
        onSummaryChange={updateSummary}
        onOpenNote={openNote}
      />
    </div>
  );
}
