// Pemesan ↔ buddy chat for the demo: status messages the buddy sends on each step, and simple
// keyword replies so a question during the presentation always gets a sensible answer.
// No backend: everything here is client-side and fictional.
import { getBuddy } from '../data/buddies'
import { getPlace } from '../data/places'
import type { BuddyRequest, ChatMessage, ChatSender, Order } from '../state/types'
import { STEP, deliveryLabel } from './orderSteps'

/** Delay before the other side "replies" (the typing dots show meanwhile). */
export const CHAT_REPLY_MS = 1600
export const MAX_CHAT_CHARS = 300
/** Messages kept per chat (oldest dropped first). */
export const MAX_CHAT_MESSAGES = 60

export const ORDER_QUICK_REPLIES: Readonly<Record<Order['type'], readonly string[]>> = {
  titip: ['Udah sampai mana?', 'Antreannya ramai?', 'Esnya dikit aja ya', 'Kalo habis, ganti yang mirip aja', 'Makasih ya!'],
  joki: ['Udah sampai mana?', 'Masih berapa orang lagi?', 'Aku otw ke titik temu', 'Kabari kalo tinggal 2 orang ya', 'Makasih ya!'],
}

export const BUDDY_QUICK_REPLIES: readonly string[] = [
  'Aku OTW ke tempatnya ya',
  'Udah sampai, lagi antre',
  'Menunya habis, mau ganti apa?',
  'Aku udah di titik antar',
  'Siap, makasih kak!',
]

const CUSTOMER_NAMES = ['Kevin', 'Alya', 'Bima', 'Nadia', 'Rafi'] as const

let seq = 0
export function chatMessage(from: ChatSender, text: string, at: number, auto = false): ChatMessage {
  seq += 1
  const message: ChatMessage = { id: `m-${at.toString(36)}-${seq}`, from, text, at }
  return auto ? { ...message, auto: true } : message
}

export function appendChat(chat: readonly ChatMessage[] | undefined, message: ChatMessage): ChatMessage[] {
  return [...(chat ?? []), message].slice(-MAX_CHAT_MESSAGES)
}

function placeName(placeId: string): string {
  return getPlace(placeId)?.name ?? 'tempatnya'
}

function firstName(buddyId: string): string {
  return getBuddy(buddyId)?.name.split(' ')[0] ?? 'buddy'
}

/** What the buddy writes when the order reaches `step` (null: nothing to say). */
export function buddyStepMessage(order: Order, step: number): string | null {
  const place = placeName(order.placeId)
  const isJoki = order.type === 'joki'
  switch (step) {
    case STEP.found:
      return `Halo! Aku ${firstName(order.buddyId)}, buddy kamu buat pesanan ini. ${
        isJoki ? `Aku yang antre di ${place} ya.` : `Aku yang beliin di ${place} ya.`
      } Kalo ada request, chat aja di sini 🙌`
    case STEP.toPlace:
      return `Aku OTW ke ${place} sekarang ya.`
    case STEP.atPlace:
      return isJoki
        ? `Udah sampai di ${place}, aku lagi antre buat kamu. Nanti aku kabari kalo udah dekat giliranmu.`
        : `Udah sampai di ${place}, lagi antre & pesenin menumu.`
    case STEP.handover:
      return isJoki
        ? `Giliranmu sekarang! Aku tunggu di kasir ${place} ya (titik temu: ${order.meetingPoint ?? 'kasir'}).`
        : `Pesanan udah di tangan, aku OTW nganter ke ${deliveryLabel(order)} ya.`
    default:
      return null
  }
}

const has = (text: string, re: RegExp) => re.test(text.toLowerCase())

/** The buddy's simulated answer to the pemesan, based on keywords and the current step. */
export function buddyReply(order: Order, text: string): string {
  const place = placeName(order.placeId)
  const isJoki = order.type === 'joki'
  if (has(text, /makasih|terima ?kasih|thanks|thx/)) return 'Sama-sama! Seneng bisa bantu 🙏'
  if (has(text, /sampai mana|sampe mana|di ?mana|posisi|udah sampai|udah sampe|lokasi/)) {
    if (order.step <= STEP.toPlace) return `Masih OTW ke ${place}, kira-kira 3 menit lagi sampai.`
    if (order.step === STEP.atPlace) return isJoki ? `Aku udah di ${place}, lagi antre.` : `Aku udah di ${place}, lagi nunggu pesanannya dibuat.`
    return isJoki ? `Aku di kasir ${place}, nunggu kamu ya.` : `Lagi jalan ke ${deliveryLabel(order)}, bentar lagi sampai.`
  }
  if (has(text, /berapa orang|antre|antri|ramai|rame|lama|berapa menit|kapan/)) {
    if (order.step <= STEP.toPlace) return 'Aku belum sampai, nanti aku kabari ramai atau nggaknya begitu sampai ya.'
    if (order.step === STEP.atPlace) return 'Lumayan, masih sekitar 4 orang di depan. Kira-kira 10 menit lagi.'
    return isJoki ? 'Udah giliranmu sekarang, langsung ke kasir ya!' : 'Udah beres antrenya, tinggal nganter.'
  }
  if (has(text, /habis|ganti|kosong/)) return 'Oke, kalo menunya habis aku chat dulu sebelum ganti ya.'
  if (has(text, /es|gula|pedas|pedes|sambal|saus|kecap|bungkus|sendok|level|tambah/)) {
    return isJoki ? 'Siap, nanti kamu bilang langsung ke kasirnya ya, aku pegangin antreannya.' : `Siap, nanti aku sampaikan ke ${place} 👍`
  }
  if (has(text, /otw|jalan|ke sana|kesana|titik temu/)) return 'Oke, aku tunggu ya. Kabari kalo udah dekat.'
  return 'Oke, noted ya!'
}

/** A stable fictional name for the pemesan of a Mode Buddy request. */
export function customerName(request: BuddyRequest): string {
  const sum = [...request.id].reduce((total, ch) => total + ch.charCodeAt(0), 0)
  return CUSTOMER_NAMES[sum % CUSTOMER_NAMES.length]
}

/** First message from the pemesan once the buddy accepts the request. */
export function customerGreeting(request: BuddyRequest): string {
  return request.type === 'joki'
    ? 'Halo kak, makasih udah ambil ordernya! Kabari ya kalo giliranku udah dekat 🙏'
    : 'Halo kak, makasih udah ambil ordernya! Kalo menunya habis, chat aku dulu ya 🙏'
}

/** The pemesan's simulated answer to the buddy. */
export function customerReply(request: BuddyRequest, text: string): string {
  if (has(text, /habis|kosong|ganti/)) return 'Yah, ganti yang paling mirip aja kak, harganya nggak apa-apa beda dikit.'
  if (has(text, /titik|di ?mana|lokasi|sampai|sampe|udah di/)) {
    return request.type === 'joki' ? 'Oke kak, aku jalan ke sana sekarang!' : 'Aku udah di lokasi antar kak, pakai jaket hitam 👋'
  }
  if (has(text, /otw|antre|antri/)) return 'Siap kak, makasih banyak ya!'
  if (has(text, /makasih|terima ?kasih/)) return 'Sama-sama kak, nanti aku kasih bintang 5 ⭐'
  return 'Oke kak 👍'
}
