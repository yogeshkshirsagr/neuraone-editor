import { registerTool } from "@/lib/agent/toolRegistry";
import searchNotes from "@/lib/agent/tools/search_notes";
import readNote from "@/lib/agent/tools/read_note";
import updateNote from "@/lib/agent/tools/update_note";
import createNote from "@/lib/agent/tools/create_note";
import findRelatedNotes from "@/lib/agent/tools/find_related_notes";

let registered = false;

export function ensureDefaultTools() {
  if (registered) return;
  [searchNotes, readNote, updateNote, createNote, findRelatedNotes].forEach(registerTool);
  registered = true;
}
