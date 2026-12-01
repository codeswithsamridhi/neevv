import React from 'react';
import { motion } from 'framer-motion';
import { ChatMessage } from '@/types/neev';
import { ExternalLink } from 'lucide-react';

function renderInline(text: string): React.ReactNode[] {
  // Split Markdown links [label](url), bare URLs https://..., and **bold**
  const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s)]+|\*\*[^*]+\*\*)/g;
  return text.split(tokenRegex).map((part, idx) => {
    const mdMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (mdMatch) {
      return (
        <a
          key={idx}
          href={mdMatch[2]}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-0.5 text-cherry-600 hover:text-cherry-700 underline font-semibold break-all"
        >
          <span>{mdMatch[1]}</span>
          <ExternalLink className="w-3 h-3 inline shrink-0" />
        </a>
      );
    }
    if (/^https?:\/\/[^\s)]+$/.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-0.5 text-cherry-600 hover:text-cherry-700 underline font-medium break-all"
        >
          <span>{part}</span>
          <ExternalLink className="w-3 h-3 inline shrink-0" />
        </a>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-ink-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderFormattedText(text: string) {
  return text.split('\n').map((rawLine, i) => {
    const line = rawLine.trim();
    if (!line) return <div key={i} className="h-2" />;
    if (line === '---' || line === '***') {
      return <hr key={i} className="my-3 border-beige-300" />;
    }
    if (line.startsWith('### ') || line.startsWith('## ')) {
      return (
        <h4 key={i} className="font-sans font-bold text-sm text-cherry-700 mt-3 mb-1">
          {renderInline(line.replace(/^#{2,3}\s+/, ''))}
        </h4>
      );
    }
    if (line.startsWith('* ') || line.startsWith('- ') || line.startsWith('• ')) {
      return (
        <div key={i} className="flex items-start gap-2 mb-1.5 pl-1">
          <span className="text-cherry-600 font-bold mt-0.5">•</span>
          <span className="flex-1">{renderInline(line.replace(/^(\*|-|•)\s+/, ''))}</span>
        </div>
      );
    }
    return (
      <p key={i} className="mb-1.5 last:mb-0">
        {renderInline(line)}
      </p>
    );
  });
}

export const ChatMessageItem: React.FC<{ msg: ChatMessage }> = ({ msg }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
    >
      {msg.role === 'user' ? (
        <div className="max-w-[78%] rounded-3xl px-5 py-3 bg-beige-200 text-ink-900 text-[15px] leading-relaxed font-normal shadow-sm">
          {msg.content}
        </div>
      ) : (
        <div className="flex items-start gap-3.5 w-full">
          <img
            src="/neev-icon.png"
            alt="Neev AI"
            className="w-8 h-8 rounded-full border border-beige-300 object-cover bg-[#F6F1E9] shrink-0 mt-0.5 shadow-sm"
          />
          <div className="flex-1 space-y-2.5 text-[15px] text-ink-800 leading-[1.7] font-normal">
            <div>{renderFormattedText(msg.content)}</div>

            {(msg.apisTriggered?.length || msg.provider) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {msg.apisTriggered?.map((apiName, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cherry-50 text-cherry-700 border border-cherry-200"
                  >
                    {apiName}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};
