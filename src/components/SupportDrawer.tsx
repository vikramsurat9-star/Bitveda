import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LogIn, MessageCircle, Send, X } from 'lucide-react';
import { QUICK_SUPPORT_TOPICS } from '../data/content';
import { buildSupportReply } from '../utils/exchange';
import type { SupportMessage, UserAccount } from '../types/bitveda';

interface SupportDrawerProps {
  open: boolean;
  user: UserAccount | null;
  liveMessages: SupportMessage[];
  unreadCount: number;
  onToggle: (next: boolean) => void;
  onOpenAuth: () => void;
  onSendMessage: (text: string) => Promise<void>;
  onMarkRead: () => void;
}

const WELCOME_MESSAGE: SupportMessage = {
  id: 'msg-welcome',
  sender: 'support',
  senderName: 'Bitveda Support',
  text: 'Hello! Welcome to Bitveda Support. Ask about USDT (TRC20) deposits, buy/sell rates, UPI payments, wallet withdrawals, or referrals.',
  timestamp: 'Now',
};

export function SupportDrawer({
  open,
  user,
  liveMessages,
  unreadCount,
  onToggle,
  onOpenAuth,
  onSendMessage,
  onMarkRead,
}: SupportDrawerProps) {
  const [guestMessages, setGuestMessages] = useState<SupportMessage[]>([WELCOME_MESSAGE]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const markedUnreadRef = useRef<number>(0);

  const displayedMessages = user ? [WELCOME_MESSAGE, ...liveMessages] : guestMessages;

  useEffect(() => {
    if (!open || !user || unreadCount <= 0) {
      markedUnreadRef.current = 0;
      return;
    }
    if (markedUnreadRef.current !== unreadCount) {
      markedUnreadRef.current = unreadCount;
      onMarkRead();
    }
  }, [open, user, unreadCount, onMarkRead]);

  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, displayedMessages.length]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    setSendError(null);

    if (!user) {
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userMsg: SupportMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: clean,
        timestamp: nowLabel,
      };
      const replyMsg: SupportMessage = {
        id: `s-${Date.now() + 1}`,
        sender: 'support',
        senderName: 'Instant Guide',
        text: buildSupportReply(clean),
        timestamp: nowLabel,
      };
      setGuestMessages((prev) => [...prev, userMsg, replyMsg]);
      setDraft('');
      return;
    }

    setSending(true);
    try {
      await onSendMessage(clean);
      setDraft('');
    } catch {
      setSendError('Message could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(draft);
  };

  return (
    <>
      {open && (
        <aside
          aria-label="Bitveda support chat"
          className="fixed bottom-22 right-4 z-40 flex h-[470px] w-[calc(100vw-2rem)] max-w-[368px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl sm:right-6"
        >
          <div className="flex items-center justify-between bg-[#0B52F5] px-5 py-4 text-white">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold">Bitveda Support Desk</h2>
              <p className="text-xs text-blue-100">
                {user
                  ? 'Live chat connected with our admin team'
                  : 'Instant answers · Sign in for live replies'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              aria-label="Close support chat"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/90 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!user && (
            <div className="flex items-center justify-between gap-2 border-b border-blue-100 bg-[#EEF4FF] px-4 py-2.5">
              <p className="text-[11px] font-medium text-[#0B1220]">
                Sign in to receive direct replies from Support.
              </p>
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0B52F5] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0842CC]"
              >
                <LogIn className="h-3 w-3" aria-hidden="true" />
                <span>Sign in</span>
              </button>
            </div>
          )}

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {displayedMessages.map((msg) => {
              const isUser = msg.sender === 'user';
              const isAdminReply = msg.sender === 'admin';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  {isAdminReply && (
                    <span className="mb-0.5 px-1 text-[10px] font-semibold text-[#0B52F5]">
                      {msg.senderName || 'Bitveda Admin'}
                    </span>
                  )}
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-[#0B52F5] text-white'
                        : isAdminReply
                          ? 'border border-blue-100 bg-[#EEF4FF] text-[#0B1220]'
                          : 'bg-slate-100 text-[#0B1220]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-slate-400">{msg.timestamp}</span>
                </div>
              );
            })}
            <div ref={listEndRef} />
          </div>

          {sendError && (
            <p className="border-t border-rose-100 bg-rose-50 px-4 py-1.5 text-[11px] font-medium text-rose-700" role="alert">
              {sendError}
            </p>
          )}

          <div className="border-t border-slate-100 px-3 pt-2.5 pb-1">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_SUPPORT_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(topic)}
                  className="whitespace-nowrap shrink-0 rounded-lg bg-[#EEF4FF] px-2.5 py-1.5 text-[11px] font-medium text-[#0B52F5] transition-colors hover:bg-blue-100 disabled:opacity-60"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 px-3 py-3"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={1000}
              disabled={sending}
              placeholder={user ? 'Message our support team...' : 'Ask a quick question...'}
              aria-label="Message Bitveda support"
              className="h-9 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B52F5] text-white hover:bg-[#0842CC] disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      )}

      <button
        type="button"
        onClick={() => onToggle(!open)}
        aria-label={open ? 'Close Bitveda Support Chat' : 'Open Bitveda Support Chat'}
        aria-expanded={open}
        className="fixed bottom-5 right-5 z-30 inline-flex h-13 w-13 items-center justify-center rounded-full bg-[#0B52F5] text-white shadow-[0_12px_28px_-8px_rgba(11,82,245,0.65)] transition-transform hover:scale-105 hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] focus-visible:ring-offset-2"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-6 w-6" />}
        {!open && unreadCount > 0 && (
          <span
            aria-label={`${unreadCount} unread support replies`}
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 font-mono text-[10px] font-bold text-white"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </>
  );
}
