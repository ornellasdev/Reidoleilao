import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { ChatMessage } from '@rei-do-leilao/shared';

export function ChatWidget({
  messages,
  onSend,
}: {
  messages: ChatMessage[];
  onSend: (text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] font-bold text-sm shadow-xl hover:scale-105 transition cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Chat ({messages.length})</span>
        </button>
      ) : (
        <div className="w-80 sm:w-96 bg-white dark:bg-[#0F211C] border border-[#0B3B2E]/20 dark:border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[420px]">
          <div className="px-4 py-3 bg-[#0B3B2E] text-[#F5F2EA] flex items-center justify-between">
            <span className="font-display font-bold text-sm">Chat da Mesa</span>
            <button onClick={() => setOpen(false)} className="cursor-pointer opacity-80 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-2 rounded-xl ${
                  m.isSystem
                    ? 'bg-[#F2C94C]/15 text-[#0B3B2E] dark:text-[#F2C94C] font-medium'
                    : 'bg-black/5 dark:bg-white/8'
                }`}
              >
                <span className="font-bold mr-1.5">{m.senderName}:</span>
                <span>{m.text}</span>
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="p-2 border-t border-black/10 dark:border-white/10 flex gap-1.5">
            <input
              type="text"
              maxLength={120}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Mande um recado (120 chars)..."
              className="flex-1 px-3 py-1.5 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-xs"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-[#0B3B2E] text-[#F2C94C] dark:bg-[#F2C94C] dark:text-[#0B3B2E] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
