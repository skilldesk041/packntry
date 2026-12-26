"use client";

import type { ReactNode } from "react";

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

type Block =
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "paragraph"; text: string };

function parseDescriptionBlocks(raw: string): Block[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let listBuffer: string[] = [];

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: "list", items: listBuffer });
      listBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    // Markdown headings: #, ##, ###
    const hashHeading = line.match(/^#{1,4}\s+(.+)$/);
    if (hashHeading?.[1]) {
      flushList();
      blocks.push({ type: "heading", text: hashHeading[1].replace(/\*\*/g, "").trim() });
      continue;
    }

    // Standalone bold heading line: **Key Features** or **Key Features:**
    const boldHeading = line.match(/^\*\*([^*]+)\*\*:?$/);
    if (boldHeading?.[1]) {
      flushList();
      blocks.push({ type: "heading", text: boldHeading[1].replace(/:$/, "").trim() });
      continue;
    }

    // Bullet item: - item, * item, • item
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch?.[1]) {
      listBuffer.push(bulletMatch[1].trim());
      continue;
    }

    flushList();
    blocks.push({ type: "paragraph", text: line });
  }

  flushList();
  return blocks;
}

/**
 * Safely renders factory-authored product descriptions with markdown-style
 * headings (`**Heading**`, `### Heading`) and bullet lists (`- item`) as clean,
 * structured React elements without using `dangerouslySetInnerHTML`.
 */
export function FormattedProductDescription({ text }: { text: string }) {
  const blocks = parseDescriptionBlocks(text);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {blocks.map((block, idx) => {
        if (block.type === "heading") {
          return (
            <h3
              key={`h-${idx}`}
              className="border-b border-border/70 pb-1.5 pt-2 text-sm font-bold tracking-tight text-foreground sm:text-[15px]"
            >
              {block.text}
            </h3>
          );
        }

        if (block.type === "list") {
          return (
            <ul key={`l-${idx}`} className="space-y-2 pl-1">
              {block.items.map((item, itemIdx) => {
                const colonIdx = item.indexOf(":");
                const hasLabel = colonIdx > 0 && colonIdx <= 28 && !item.startsWith("**");
                return (
                  <li
                    key={`li-${itemIdx}`}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                  >
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0E5A36]"
                      aria-hidden="true"
                    />
                    <span>
                      {hasLabel ? (
                        <>
                          <strong className="font-semibold text-foreground">
                            {item.slice(0, colonIdx)}:
                          </strong>
                          {renderInlineBold(item.slice(colonIdx + 1))}
                        </>
                      ) : (
                        renderInlineBold(item)
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          );
        }

        return (
          <p key={`p-${idx}`} className="text-sm leading-relaxed text-muted-foreground">
            {renderInlineBold(block.text)}
          </p>
        );
      })}
    </div>
  );
}
