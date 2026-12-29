import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { subscribeSupportMessages } from '../lib/firestoreRepo';
import type { SupportMessage, SupportThread, SupportThreadStatus } from '../types/bitveda';

interface SupportMessagesTabProps {
  threads: SupportThread[];
  onSendReply: (userId: string, text: string) => Promise<void>;
  onMarkRead: (userId: string) => void;
  onUpdateStatus: (userId: string, status: SupportThreadStatus) => Promise<void>;
  onDeleteThread: (userId: string) => Promise<void>;
}

const QUICK_REPLIES = [
  'Thanks for reaching out! Checking your order now.',
  'Please share your 12-digit UTR or TRC20 transaction hash.',
  'Payment verified. Your USDT/INR payout is being processed.',
  'Your request is completed. Let us know if you need anything else!',
];

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SupportMessagesTab({
  threads,
  onSendReply,
  onMarkRead,
  onUpdateStatus,
  onDeleteThread,
}: SupportMessagesTabProps) {
  const [filter, setFilter] = useState<'all' | SupportThreadStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const markedKeyRef = useRef<string | null>(null);

  const filteredThreads = threads.filter((t) => {
    if (filter !== 'all' && t.status !== filter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [t.userName, t.userEmail, t.lastMessage, t.uid].join(' ').toLowerCase().includes(q);
  });

  const selectedThread = threads.find((t) => t.uid === selectedUid) ?? null;

  // Auto-clear selection if deleted
  useEffect(() => {
    if (selectedUid && !threads.some((t) => t.uid === selectedUid)) {
      setSelectedUid(null);
      setMessages([]);
      setConfirmDelete(false);
    }
  }, [threads, selectedUid]);

  // Subscribe to messages of selected thread
  useEffect(() => {
    if (!selectedUid) {
      setMessages([]);
      setLoadingMsgs(false);
      return;
    }
    setLoadingMsgs(true);
    setErrorText(null);
    const unsub = subscribeSupportMessages(
      selectedUid,
      (items) => {
        setMessages(items);
        setLoadingMsgs(false);
      },
      () => {
        setErrorText('Unable to load messages for this conversation.');
        setLoadingMsgs(false);
      }
    );
    return unsub;
  }, [selectedUid]);

  // Mark thread read once per unread state when admin views it
  useEffect(() => {
    if (!selectedThread || selectedThread.unreadForAdmin <= 0) {
      markedKeyRef.current = null;
      return;
    }
    const key = `${selectedThread.uid}:${selectedThread.unreadForAdmin}`;
    if (markedKeyRef.current !== key) {
      markedKeyRef.current = key;
      onMarkRead(selectedThread.uid);
    }
  }, [selectedThread, onMarkRead]);

  // Auto-scroll to newest message
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, selectedUid]);

  const handleSelectThread = (thread: SupportThread) => {
    setSelectedUid(thread.uid);
    setConfirmDelete(false);
    setErrorText(null);
  };

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedThread || !replyDraft.trim() || sending) return;
    setSending(true);
    setErrorText(null);
    try {
      await onSendReply(selectedThread.uid, replyDraft.trim());
      setReplyDraft('');
    } catch {
      setErrorText('Reply failed to send. Please check your admin permissions.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!selectedThread) return;
    const nextStatus: SupportThreadStatus =
      selectedThread.status === 'resolved' ? 'open' : 'resolved';
    try {
      await onUpdateStatus(selectedThread.uid, nextStatus);
    } catch {
      setErrorText('Unable to update conversation status.');
    }
  };

  const handleDelete = async () => {
    if (!selectedThread) return;
    try {
      await onDeleteThread(selectedThread.uid);
      setConfirmDelete(false);
      setSelectedUid(null);
    } catch {
      setErrorText('Unable to delete this conversation.');
    }
  };

  const openCount = threads.filter((t) => t.status === 'open').length;
  const resolvedCount = threads.filter((t) => t.status === 'resolved').length;

  return (
    <div className="grid min-h-[600px] overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
      {/* Left pane: Conversation List */}
      <div
        className={`flex min-w-0 flex-col border-slate-200 lg:col-span-4 lg:border-r ${
          selectedThread ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="space-y-3 border-b border-slate-100 p-4">
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: 'all', label: `All (${threads.length})` },
                { id: 'open', label: `Open (${openCount})` },
                { id: 'resolved', label: `Resolved (${resolvedCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`flex-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                  filter === item.id
                    ? 'bg-white text-[#0B1220] shadow-xs'
                    : 'text-[#526075] hover:text-[#0B1220]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, email, message..."
              aria-label="Search support conversations"
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
            />
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {filteredThreads.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <MessageCircle className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-[#0B1220]">
                {threads.length === 0 ? 'No support chats yet' : 'No matching chats'}
              </p>
              <p className="mt-1 text-xs text-[#526075]">
                {threads.length === 0
                  ? 'Messages sent by signed-in visitors in the Support Chat will appear here live.'
                  : 'Try clearing your search or switching the status filter.'}
              </p>
            </div>
          ) : (
            filteredThreads.map((thread) => {
              const active = thread.uid === selectedUid;
              return (
                <button
                  key={thread.uid}
                  type="button"
                  onClick={() => handleSelectThread(thread)}
                  className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                    active ? 'bg-[#EEF4FF]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B52F5]/10 text-xs font-bold text-[#0B52F5] uppercase">
                    {thread.userName.slice(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-[#0B1220]">
                        {thread.userName}
                      </p>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatShortTime(thread.updatedAt)}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[#526075]">{thread.userEmail}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-[#0B1220]/80">
                        {thread.lastSender === 'admin' ? (
                          <span className="font-semibold text-[#0B52F5]">You: </span>
                        ) : null}
                        {thread.lastMessage}
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {thread.status === 'resolved' && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#059669]">
                            Resolved
                          </span>
                        )}
                        {thread.unreadForAdmin > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0B52F5] px-1 font-mono text-[10px] font-bold text-white">
                            {thread.unreadForAdmin > 99 ? '99+' : thread.unreadForAdmin}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right pane: Selected Conversation */}
      <div
        className={`flex min-w-0 flex-col lg:col-span-8 ${
          selectedThread ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {!selectedThread ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#0B52F5]">
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-base font-bold text-[#0B1220]">
              Select a conversation
            </h2>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#526075]">
              Pick any user thread on the left to read their chat history and send an instant reply back to their Bitveda Support drawer.
            </p>
          </div>
        ) : (
          <>
            {/* Conversation Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedUid(null)}
                  aria-label="Back to conversations"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-[#0B1220] hover:bg-slate-50 lg:hidden"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-display text-sm font-bold text-[#0B1220]">
                      {selectedThread.userName}
                    </h2>
                    <span
                      className={`inline-block shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                        selectedThread.status === 'resolved'
                          ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                          : 'border-blue-200 bg-blue-50 text-[#0B52F5]'
                      }`}
                    >
                      {selectedThread.status === 'resolved' ? 'Resolved' : 'Open'}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#526075]">{selectedThread.userEmail}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggleStatus()}
                  className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0B1220] hover:bg-slate-50"
                >
                  {selectedThread.status === 'resolved' ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reopen</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                      <span>Mark Resolved</span>
                    </>
                  )}
                </button>

                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleDelete()}
                      className="h-8 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-[#526075] hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete conversation"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Messages Feed */}
            <div className="max-h-[420px] flex-1 space-y-3 overflow-y-auto bg-[#FAFCFF] px-4 py-4 sm:px-5">
              {loadingMsgs ? (
                <p className="py-10 text-center text-xs text-[#526075]">Loading messages...</p>
              ) : messages.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#526075]">
                  No messages found in this thread.
                </p>
              ) : (
                messages.map((msg) => {
                  const isAdminMsg = msg.sender === 'admin';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                    >
                      <span className="mb-0.5 px-1 text-[10px] font-semibold text-[#526075]">
                        {isAdminMsg ? `${msg.senderName || 'Admin'} (You)` : selectedThread.userName}
                      </span>
                      <div
                        className={`max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          isAdminMsg
                            ? 'bg-[#0B52F5] text-white'
                            : 'border border-slate-200 bg-white text-[#0B1220]'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-slate-400">
                        {msg.createdAt ? formatShortTime(msg.createdAt) : msg.timestamp}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={listEndRef} />
            </div>

            {errorText && (
              <p
                role="alert"
                className="border-t border-rose-100 bg-rose-50 px-5 py-2 text-xs font-medium text-rose-700"
              >
                {errorText}
              </p>
            )}

            {/* Quick reply templates */}
            <div className="border-t border-slate-100 bg-white px-4 pt-2.5 pb-1 sm:px-5">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {QUICK_REPLIES.map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setReplyDraft(tpl)}
                    className="whitespace-nowrap shrink-0 rounded-lg bg-[#EEF4FF] px-2.5 py-1.5 text-[11px] font-medium text-[#0B52F5] transition-colors hover:bg-blue-100"
                  >
                    {tpl}
                  </button>
                ))}
              </div>
            </div>

            {/* Reply Composer */}
            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-5"
            >
              <input
                type="text"
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                maxLength={1000}
                disabled={sending}
                placeholder={`Reply to ${selectedThread.userName}...`}
                aria-label="Reply to user message"
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || !replyDraft.trim()}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#0B52F5] px-4 text-xs font-semibold text-white hover:bg-[#0842CC] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send Reply</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
