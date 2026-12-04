export function extractOpenAIText(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const root = data as Record<string, unknown>;
  if (typeof root.output_text === "string") {
    return root.output_text.trim();
  }

  const chunks: string[] = [];
  const output = root.output;

  if (Array.isArray(output)) {
    for (const item of output) {
      if (!item || typeof item !== "object") continue;
      const itemContent = (item as Record<string, unknown>).content;
      if (!Array.isArray(itemContent)) continue;

      for (const block of itemContent) {
        if (!block || typeof block !== "object") continue;
        const text = (block as Record<string, unknown>).text;
        if (typeof text === "string") chunks.push(text);
      }
    }
  }

  return chunks.join("\n").trim();
}
