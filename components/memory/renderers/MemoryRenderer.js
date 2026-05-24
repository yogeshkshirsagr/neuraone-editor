"use client";

import DocumentRenderer from "./DocumentRenderer";
import ImageRenderer from "./ImageRenderer";
import LinkRenderer from "./LinkRenderer";
import NoteRenderer from "./NoteRenderer";
import TaskRenderer from "./TaskRenderer";

export default function MemoryRenderer(props) {
  const { memoryItem } = props;
  
  switch (memoryItem?.type) {
    case "document":
      return <DocumentRenderer {...props} />;
    case "image":
      return <ImageRenderer {...props} />;
    case "link":
      return <LinkRenderer {...props} />;
    case "task":
      return <TaskRenderer {...props} />;
    case "note":
    default:
      return <NoteRenderer {...props} />;
  }
}
