function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function inline(raw: string) {
  const pattern = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;
  let html = "";
  let last = 0;
  for (const match of raw.matchAll(pattern)) {
    const index = match.index ?? 0;
    html += escapeHtml(raw.slice(last, index));
    if (match[1] && match[2]) {
      const href = match[2];
      const external = href.startsWith("http");
      html += `<a href="${escapeHtml(href)}" class="text-navy underline"${external ? ' rel="nofollow noopener noreferrer" target="_blank"' : ""}>${escapeHtml(match[1])}</a>`;
    } else if (match[3]) {
      html += `<strong>${escapeHtml(match[3])}</strong>`;
    } else if (match[4]) {
      html += `<em>${escapeHtml(match[4])}</em>`;
    }
    last = index + match[0].length;
  }
  html += escapeHtml(raw.slice(last));
  return html;
}

export function renderMarkdown(source: string) {
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  const out: string[] = [];
  let list: "ul" | "ol" | null = null;
  let paragraph: string[] = [];
  let blanks = 0;
  let started = false;

  const closeList = () => {
    if (!list) return;
    out.push(`</${list}>`);
    list = null;
  };

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    out.push(`<p class="mb-2">${paragraph.join("<br>")}</p>`);
    paragraph = [];
  };

  const gap = () => {
    if (blanks > 1) out.push("<br>".repeat(blanks - 1));
    blanks = 0;
  };

  for (const line of lines) {
    if (!line.trim()) {
      if (paragraph.length > 0 || list) {
        flushParagraph();
        closeList();
        blanks = 1;
        started = true;
      } else if (started) {
        blanks += 1;
      }
      continue;
    }
    const heading = /^(#{1,3}) (.+)$/.exec(line);
    if (heading) {
      flushParagraph();
      closeList();
      gap();
      out.push(`<h3 class="mb-1 font-semibold text-deep">${inline(heading[2])}</h3>`);
      started = true;
      continue;
    }
    const bullet = /^[-*] (.+)$/.exec(line);
    if (bullet) {
      flushParagraph();
      if (list !== "ul") {
        closeList();
        gap();
        list = "ul";
        out.push('<ul class="mb-2 list-disc pl-5">');
      }
      out.push(`<li>${inline(bullet[1])}</li>`);
      started = true;
      continue;
    }
    const numbered = /^\d+\. (.+)$/.exec(line);
    if (numbered) {
      flushParagraph();
      if (list !== "ol") {
        closeList();
        gap();
        list = "ol";
        out.push('<ol class="mb-2 list-decimal pl-5">');
      }
      out.push(`<li>${inline(numbered[1])}</li>`);
      started = true;
      continue;
    }
    closeList();
    if (paragraph.length === 0) gap();
    paragraph.push(inline(line));
    started = true;
  }
  flushParagraph();
  closeList();
  if (blanks > 0) out.push("<br>".repeat(blanks));
  return out.join("");
}
