const tools = new Map();

export function registerTool(tool) {
  if (!tool?.name || typeof tool.execute !== "function") {
    throw new Error("Agent tools require a name and execute function.");
  }

  tools.set(tool.name, tool);
}

export function getTool(name) {
  return tools.get(name);
}

export function listTools() {
  return Array.from(tools.values());
}

export function getToolManifest() {
  return listTools().map(({ name, description, parameters }) => ({
    name,
    description,
    parameters,
  }));
}
