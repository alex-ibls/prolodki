import { renderMarkdown } from "@/lib/markdown";

export function MarkdownView({ source }: { source: string }) {
  const html = renderMarkdown(source);
  if (!html) return null;
  return <div className="text-sm leading-6" dangerouslySetInnerHTML={{ __html: html }} />;
}
