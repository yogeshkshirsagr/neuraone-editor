import OpenAI from "openai";

import prisma from "@/lib/prisma";
import { TOOL_STATUS, summarizeToolOutput } from "@/lib/agent/actions";
import { ensureDefaultTools } from "@/lib/agent/tools/index";
import { getTool } from "@/lib/agent/toolRegistry";
import { planAgentActions } from "@/lib/agent/planner";
import { pickSourcesUsedInAnswer } from "@/lib/retrieval";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function safeToolInput(input, context) {
  const next = { ...(input || {}) };
  if (next.useTopSearchResult) {
    const top = context.searchResults?.[0];
    next.noteId = top?.noteId || top?.id || null;
    delete next.useTopSearchResult;
  }
  return next;
}

function compactExecution(execution) {
  return {
    id: execution.id,
    toolName: execution.toolName,
    status: execution.status,
    label: execution.label,
    description: execution.description,
    startedAt: execution.startedAt,
    completedAt: execution.completedAt,
    summary: execution.output?.summary || null,
  };
}

function createAnswerContext(toolOutputs) {
  return toolOutputs
    .map(({ toolName, output }) => {
      if (toolName === "search_notes") {
        return `SEARCH RESULTS:\n${(output.results || [])
          .filter((item) => Number(item.confidenceScore || item.score || 0) >= 0.34)
          .slice(0, 4)
          .map((item, index) => `${index + 1}. ${item.title} (${item.folderName || "General"}, confidence ${item.confidence || item.score})\n${item.preview || item.chunkContent || ""}`)
          .join("\n\n")}`;
      }

      if (toolName === "read_note" && output.note) {
        return `READ NOTE:\nTITLE: ${output.note.title}\nFOLDER: ${output.note.folderName}\nCONTENT: ${output.note.content || output.note.preview || ""}`;
      }

      if (toolName === "find_related_notes") {
        return `CONNECTED NOTES:\n${(output.related || []).map((item) => `- ${item.title} (${item.folderName || "General"})`).join("\n")}`;
      }

      if ((toolName === "create_note" || toolName === "update_note") && output.note) {
        return `${toolName === "create_note" ? "CREATED" : "UPDATED"} NOTE: ${output.note.title}`;
      }

      return "";
    })
    .filter(Boolean)
    .join("\n\n---\n\n");
}

function collectSources(toolOutputs, message) {
  const search = toolOutputs.find((item) => item.toolName === "search_notes")?.output?.results || [];
  const direct = [];
  const relationIntent = /\b(connected|connection|linked|related|relation|backlink|links?)\b/i.test(message || "");
  const minimum = relationIntent ? 0.74 : 0.38;

  for (const item of toolOutputs) {
    if (item.output?.note && Number(item.output.note.confidenceScore || item.output.note.score || 1) >= minimum) direct.push(item.output.note);
    if (Array.isArray(item.output?.related)) {
      direct.push(...item.output.related.filter((source) => Number(source.confidenceScore || source.similarity || 0) >= minimum));
    }
  }

  const pseudoRetrieved = search.map((source) => ({
    noteId: source.noteId,
    title: source.title,
    chunkContent: source.chunkContent || source.preview,
    summary: source.preview,
    aiSummary: source.preview,
    hybridScore: Number(source.score || 0),
    source,
  }));

  const picked = pickSourcesUsedInAnswer(pseudoRetrieved, message, 4, message);
  const strongSearch = search.filter((source) => Number(source.confidenceScore || source.score || 0) >= (relationIntent ? 0.52 : 0.42));
  const merged = [...direct, ...picked, ...strongSearch]
    .filter(Boolean)
    .filter((source, index, all) => all.findIndex((item) => (item.noteId || item.id) === (source.noteId || source.id)) === index)
    .sort((a, b) => Number(b.confidenceScore || b.score || b.similarity || 0) - Number(a.confidenceScore || a.score || a.similarity || 0))
    .slice(0, relationIntent ? 3 : 4);

  return merged.map((source) => {
    const safe = { ...source };
    delete safe.chunkContent;
    delete safe.content;
    return safe;
  });
}

async function generateAssistantMessage({ conversation, message, toolOutputs, sources }) {
  const context = createAnswerContext(toolOutputs);
  const mutation = toolOutputs.find((item) => ["create_note", "update_note"].includes(item.toolName));
  const relationIntent = /\b(connected|connection|linked|related|relation|backlink|links?)\b/i.test(message || "");
  const relatedOutput = toolOutputs.find((item) => item.toolName === "find_related_notes")?.output;

  if (!context) {
    return "I could not find that in workspace notes.";
  }

  if (relationIntent && relatedOutput && !relatedOutput.related?.length) {
    const target = toolOutputs.find((item) => item.toolName === "read_note")?.output?.note;
    return target?.title
      ? `I do not see a strong explicit connection from "${target.title}" to another note.`
      : "I do not see a strong explicit note connection for that.";
  }

  const completion = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    temperature: 0.1,
    messages: [
      {
        role: "system",
        content: `You are NeuraOne AI, a professional workspace assistant.\nAnswer from the provided tool context only. Do not expose JSON, ids, paths, tool internals, or database details. Be concise and natural. Mention only notes with clear evidence. If a note was created or updated, confirm the action and mention the note title. For connected-note questions, distinguish direct links from weaker matches and say when no strong connection is found.\n\nWORKSPACE: ${conversation.workspace.name}\nMEMORY: ${conversation.memorySummary || ""}\n\nTOOL CONTEXT:\n${context}`,
      },
      { role: "user", content: message },
    ],
  });

  const answer = completion?.choices?.[0]?.message?.content?.trim();
  if (answer) return answer;
  if (mutation?.output?.note?.title) {
    return `${mutation.toolName === "create_note" ? "Created" : "Updated"} "${mutation.output.note.title}".`;
  }
  if (sources.length) {
    return `I found ${sources.length} relevant ${sources.length === 1 ? "note" : "notes"}.`;
  }
  return "I could not find that in workspace notes.";
}

export async function runAgent({
  message,
  workspaceId,
  userId,
  conversation,
  userMessageId,
  onEvent,
}) {
  ensureDefaultTools();

  const plan = planAgentActions({ message });
  const context = { searchResults: [] };
  const toolOutputs = [];
  const executions = [];

  await onEvent?.({ type: "plan", label: `Running ${plan.length} ${plan.length === 1 ? "tool" : "tools"}`, steps: plan.map((step) => ({ toolName: step.toolName, label: step.label, status: TOOL_STATUS.QUEUED })) });

  for (const step of plan) {
    const tool = getTool(step.toolName);
    if (!tool) continue;

    const execution = await prisma.chatToolExecution.create({
      data: {
        conversationId: conversation.id,
        toolName: step.toolName,
        status: TOOL_STATUS.QUEUED,
        label: step.label,
        description: step.description,
        input: { label: step.label },
      },
    });
    executions.push(execution);
    await onEvent?.({ type: "tool", execution: compactExecution(execution) });

    const running = await prisma.chatToolExecution.update({
      where: { id: execution.id },
      data: { status: TOOL_STATUS.RUNNING },
    });
    await onEvent?.({ type: "tool", execution: compactExecution(running), message: `${step.label}...` });

    try {
      const input = safeToolInput(step.input, context);
      const output = await tool.execute({ ...input, workspaceId, userId, userMessageId });
      if (step.toolName === "search_notes") {
        context.searchResults = output.results || [];
      }

      const summary = summarizeToolOutput(step.toolName, output);
      const completed = await prisma.chatToolExecution.update({
        where: { id: execution.id },
        data: {
          status: TOOL_STATUS.COMPLETED,
          output: { summary },
          completedAt: new Date(),
        },
      });

      toolOutputs.push({ toolName: step.toolName, output });
      await onEvent?.({ type: "tool", execution: compactExecution(completed), message: summary });
    } catch (error) {
      const failed = await prisma.chatToolExecution.update({
        where: { id: execution.id },
        data: {
          status: TOOL_STATUS.FAILED,
          output: { summary: "Tool failed" },
          completedAt: new Date(),
        },
      });
      await onEvent?.({ type: "tool", execution: compactExecution(failed), message: "A workspace action failed." });
      throw error;
    }
  }

  const sources = collectSources(toolOutputs, message);
  const assistantMessage = await generateAssistantMessage({
    conversation,
    message,
    toolOutputs,
    sources,
  });

  return {
    message: assistantMessage,
    sources,
    executions,
    toolOutputs,
  };
}
