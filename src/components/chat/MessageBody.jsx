import { parseBlocks } from '../../chat/markdown.js';

function Inline({ parts }) {
  return parts.map((part, i) => (part.bold ? <strong key={i} className="font-semibold text-white">{part.text}</strong> : part.text));
}

// Renders a reply as paragraphs, lists and bold. Built from data (see chat/markdown.js), never
// from an HTML string, so nothing in a reply can inject markup. Newlines are kept.
export default function MessageBody({ text }) {
  const blocks = parseBlocks(text);

  return (
    <div className="flex flex-col gap-2">
      {blocks.map((block, i) => {
        if (block.type === 'list') {
          const List = block.ordered ? 'ol' : 'ul';
          return (
            <List key={i} className={`pl-4 flex flex-col gap-1 ${block.ordered ? 'list-decimal' : 'list-disc'} marker:text-gray-500`}>
              {block.items.map((item, j) => <li key={j}><Inline parts={item} /></li>)}
            </List>
          );
        }
        return (
          <p key={i}>
            {block.lines.map((line, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <Inline parts={line} />
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
