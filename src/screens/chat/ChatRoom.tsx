import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Send } from 'lucide-react'
import { Avatar, Header, Screen, type Tone } from '../../components'
import { cx } from '../../lib/cx'
import { MAX_CHAT_CHARS } from '../../lib/orderChat'
import type { ChatMessage, ChatSender } from '../../state/types'

interface ChatRoomProps {
  title: string
  subtitle: ReactNode
  /** Name of the other person (avatar initials). */
  otherName: string
  messages: readonly ChatMessage[]
  /** Which side this screen writes as. */
  me: ChatSender
  onSend: (text: string) => void
  onBack: () => void
  quickReplies: readonly string[]
  /** Text shown instead of the composer once the order is over (null = chat open). */
  closedNote: string | null
  /** Short status line pinned above the messages (current tracking step). */
  status?: ReactNode
  tone?: Tone
}

function clock(at: number): string {
  const d = new Date(at)
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`
}

/** Pemesan ↔ buddy chat (used by Lacak Pesanan and Mode Buddy). */
export function ChatRoom({
  title,
  subtitle,
  otherName,
  messages,
  me,
  onSend,
  onBack,
  quickReplies,
  closedNote,
  status,
  tone = 'light',
}: ChatRoomProps) {
  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const dark = tone === 'dark'
  const last = messages[messages.length - 1]
  // The other side "types" until it answers our last message.
  const typing = closedNote === null && last?.from === me

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, typing])

  const send = (text: string) => {
    if (!text.trim()) return
    onSend(text)
    setDraft('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    send(draft)
  }

  const footer =
    closedNote === null ? (
      <div className="flex flex-col gap-2.5">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5" aria-label="Balasan cepat">
          {quickReplies.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => send(q)}
              className={cx(
                'h-9 shrink-0 rounded-full border px-3 text-[12.5px] font-semibold whitespace-nowrap transition-colors active:scale-[0.97] focus-visible:ring-[3px] focus-visible:ring-primary/40 focus-visible:outline-none',
                dark
                  ? 'border-white/15 bg-white/10 text-buddy-text hover:bg-white/15'
                  : 'border-primary/30 bg-primary-light text-primary-dark hover:bg-[#d6ecdf]',
              )}
            >
              {q}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex items-center gap-2">
          <label htmlFor="order-chat-input" className="sr-only">
            Tulis pesan untuk {otherName}
          </label>
          <input
            id="order-chat-input"
            value={draft}
            maxLength={MAX_CHAT_CHARS}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Chat ${otherName}…`}
            autoComplete="off"
            enterKeyHint="send"
            className={cx(
              'h-12 min-w-0 flex-1 rounded-[14px] border px-3.5 text-[15px] focus:ring-2 focus:ring-primary/25 focus:outline-none',
              dark
                ? 'border-white/15 bg-buddy-bg text-buddy-text placeholder:text-buddy-muted focus:border-accent'
                : 'border-line bg-surface text-ink focus:border-primary',
            )}
          />
          <button
            type="submit"
            aria-label="Kirim"
            disabled={!draft.trim()}
            className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-primary text-white shadow-cta transition-transform active:scale-95 disabled:opacity-50 disabled:shadow-none focus-visible:ring-[3px] focus-visible:ring-primary/45 focus-visible:outline-none"
          >
            <Send size={20} strokeWidth={2.2} aria-hidden />
          </button>
        </form>
      </div>
    ) : (
      <p className={cx('py-1 text-center text-[13px]', dark ? 'text-buddy-muted' : 'text-muted')}>{closedNote}</p>
    )

  return (
    <Screen footer={footer} footerStyle="bar" tone={tone}>
      <Header
        tone={tone}
        title={
          <span className="flex items-center gap-2.5">
            <Avatar name={otherName} size={34} />
            <span className="truncate">{title}</span>
          </span>
        }
        subtitle={subtitle}
        onBack={onBack}
      />

      {status && (
        <div
          aria-live="polite"
          className={cx(
            'mb-3 rounded-[12px] px-3.5 py-2.5 text-[12.5px] leading-[1.35] font-semibold',
            dark ? 'bg-white/10 text-accent' : 'bg-primary-light text-primary-dark',
          )}
        >
          {status}
        </div>
      )}

      <ol className="flex flex-col gap-2.5" aria-live="polite" aria-label="Percakapan">
        {messages.length === 0 && (
          <li className={cx('py-6 text-center text-[13px]', dark ? 'text-buddy-muted' : 'text-muted')}>
            Belum ada pesan. Sapa {otherName} dulu, yuk!
          </li>
        )}
        {messages.map((m) => {
          const mine = m.from === me
          return (
            <li key={m.id} className={cx('animate-screen-in flex max-w-[82%] flex-col', mine ? 'self-end items-end' : 'self-start items-start')}>
              <p
                className={cx(
                  'rounded-[16px] px-3.5 py-2.5 text-[14.5px] leading-[19px] whitespace-pre-wrap break-words',
                  mine
                    ? 'rounded-br-[6px] bg-primary text-white'
                    : dark
                      ? 'rounded-bl-[6px] bg-buddy-card text-buddy-text'
                      : 'rounded-bl-[6px] bg-surface text-ink shadow-soft',
                )}
              >
                {m.text}
              </p>
              <span className={cx('mt-1 px-1 text-[11px]', dark ? 'text-buddy-muted' : 'text-muted')}>
                {m.auto ? 'Update status · ' : ''}
                {clock(m.at)}
              </span>
            </li>
          )
        })}
        {typing && (
          <li className="self-start">
            <span
              role="status"
              aria-label={`${otherName} sedang mengetik`}
              className={cx('flex gap-1 rounded-[16px] rounded-bl-[6px] px-3.5 py-3.5', dark ? 'bg-buddy-card' : 'bg-surface shadow-soft')}
            >
              {[0, 1, 2].map((d) => (
                <span key={d} className="size-2 animate-pulse rounded-full bg-primary/60" style={{ animationDelay: `${d * 150}ms` }} />
              ))}
            </span>
          </li>
        )}
      </ol>
      <div ref={endRef} />
    </Screen>
  )
}
