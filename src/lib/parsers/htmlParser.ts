export function extractHandlesFromHtml(html: string): string[] {
  const handles = new Set<string>();
  const linkRegex = /instagram\.com\/(?:_u\/)?([a-zA-Z0-9._]{1,30})/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(html)) !== null) {
    const handle = match[1].toLowerCase();
    if (!["p", "reel", "stories", "explore", "accounts", "direct"].includes(handle)) {
      handles.add(handle);
    }
  }
  return Array.from(handles);
}

export function countHtmlEntries(html: string): number {
  const rows = html.match(/class="[^"]*pam[^"]*"/gi);
  if (rows && rows.length > 0) return rows.length;
  const links = html.match(/<a\s+href=/gi);
  return links ? links.length : 0;
}
