'use client';

import React from 'react';

interface MarkdownRendererProps {
  content: string;
}

/**
 * Clean, lightweight, safe Markdown renderer for structured AI answers.
 * Supports headings (###, ##, #), bullet lists, bold (**), inline code, and Markdown tables.
 */
export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let currentTable: string[] = [];
  let inTable = false;
  let keyIndex = 0;

  const flushTable = () => {
    if (currentTable.length > 0) {
      const headerLine = currentTable[0];
      const dataLines = currentTable.slice(2); // Skip header divider

      const headers = headerLine
        .split('|')
        .map((h) => h.trim())
        .filter((h) => h.length > 0);

      const rows = dataLines
        .map((line) =>
          line
            .split('|')
            .map((c) => c.trim())
            .filter((c, idx, arr) => (idx === 0 && c === '' ? false : idx === arr.length - 1 && c === '' ? false : true))
        )
        .filter((r) => r.length > 0);

      elements.push(
        <div key={`table-${keyIndex++}`} className="ai-table-wrapper">
          <table className="ai-data-table">
            <thead>
              <tr>
                {headers.map((h, i) => (
                  <th key={i}>{formatInline(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>{formatInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      currentTable = [];
      inTable = false;
    }
  };

  const formatInline = (text: string): React.ReactNode => {
    // Basic inline formatting: **bold**, `code`, links
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={i} className="ai-inline-code">{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Table line detection
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      inTable = true;
      currentTable.push(line.trim());
      continue;
    } else if (inTable) {
      flushTable();
    }

    // Headings
    if (line.startsWith('### ')) {
      elements.push(<h4 key={`h3-${keyIndex++}`} className="ai-heading-3">{formatInline(line.slice(4))}</h4>);
    } else if (line.startsWith('## ')) {
      elements.push(<h3 key={`h2-${keyIndex++}`} className="ai-heading-2">{formatInline(line.slice(3))}</h3>);
    } else if (line.startsWith('# ')) {
      elements.push(<h2 key={`h1-${keyIndex++}`} className="ai-heading-1">{formatInline(line.slice(2))}</h2>);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <li key={`li-${keyIndex++}`} className="ai-list-item">
          {formatInline(line.slice(2))}
        </li>
      );
    } else if (/^\d+\.\s/.test(line)) {
      const text = line.replace(/^\d+\.\s/, '');
      elements.push(
        <li key={`oli-${keyIndex++}`} className="ai-list-item-numbered">
          {formatInline(text)}
        </li>
      );
    } else if (line.trim() === '') {
      elements.push(<div key={`sp-${keyIndex++}`} className="ai-spacer" />);
    } else {
      elements.push(<p key={`p-${keyIndex++}`} className="ai-paragraph">{formatInline(line)}</p>);
    }
  }

  if (inTable) {
    flushTable();
  }

  return <div className="ai-formatted-content">{elements}</div>;
}
