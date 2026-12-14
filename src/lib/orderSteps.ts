// Tracking steps + the "Estimasi" headline for 7 · Lacak (titip) and 7a · Lacak (joki).
import { getPlace } from '../data/places'
import type { Order, Place } from '../state/types'

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

/** "Anggrek" + "Lobby lt. 1" → "Anggrek lobby lt. 1" (as in the Figma step). */
export function deliveryLabel(order: Order): string {
  return order.deliverTo ? `${order.deliverTo.campus} ${lowerFirst(order.deliverTo.detail)}` : 'lokasimu'
}

function placeLabel(order: Order): string {
  return getPlace(order.placeId)?.name ?? 'tempat tujuan'
}

/**
 * Step indexes (same for both order types):
 * 0 dibuat · 1 buddy ditemukan · 2 buddy OTW ke tempat · 3 buddy di tempat (antre) · 4 antar / giliranmu · 5 selesai
 */
export const STEP = { created: 0, found: 1, toPlace: 2, atPlace: 3, handover: 4 } as const

export function getTrackingSteps(order: Order): string[] {
  const place = placeLabel(order)
  if (order.type === 'joki') {
    return [
      'Pesanan dibuat',
      'Buddy ditemukan',
      `Buddy OTW ke ${place}`,
      'Buddy sudah di lokasi & sedang mengantre',
      'Giliranmu! Datang ke kasir',
      'Selesai',
    ]
  }
  return [
    'Pesanan dibuat',
    'Buddy ditemukan',
    `Buddy OTW ke ${place}`,
    `Buddy sudah di ${place}, antre & membeli`,
    `Buddy OTW nganter ke ${deliveryLabel(order)}`,
    'Pesanan diterima',
  ]
}

/** Last step the demo timer may reach; the final step only happens when the user confirms. */
export function lastAutoStep(order: Order): number {
  return getTrackingSteps(order).length - 2
}

export function lastStep(order: Order): number {
  return getTrackingSteps(order).length - 1
}

export interface TrackingHeadline {
  label: 'Estimasi'
  title: string
  body: string
}

function headline(title: string, body: string): TrackingHeadline {
  return { label: 'Estimasi', title, body }
}

export function getTrackingHeadline(order: Order, place?: Place): TrackingHeadline {
  const placeName = place?.name ?? 'tempat tujuan'
  if (order.status === 'dibatalkan') {
    return headline('Dibatalkan', 'Pesanan dibatalkan. Dana dikembalikan ke saldomu.')
  }
  if (order.status === 'menunggu_bayar') {
    return headline('Menunggu pembayaran', 'Selesaikan pembayaran QRIS / e-wallet agar buddy bisa mulai.')
  }
  const step = Math.min(order.step, lastStep(order))

  if (order.type === 'joki') {
    const meet = order.meetingPoint ?? 'titik temu'
    switch (step) {
      case STEP.created:
      case STEP.found:
        return headline('Giliran ±18 menit', `Buddy terverifikasi NIM sudah ditemukan dan bersiap ke ${placeName}.`)
      case STEP.toPlace:
        return headline('Giliran ±15 menit', `Buddy sedang OTW ke ${placeName} untuk mengantre buatmu.`)
      case STEP.atPlace:
        return headline('Giliran ±10 menit', 'Buddy sudah di lokasi dan mengantre. Kami kabari saat giliranmu tinggal 2 orang.')
      case STEP.handover:
        return headline('Giliranmu sekarang!', `Datang ke kasir ${placeName}, buddy menunggumu (titik temu: ${meet}).`)
      default:
        return headline('Selesai', 'Giliranmu sudah dipakai. Dana diteruskan ke buddy.')
    }
  }

  switch (step) {
    case STEP.created:
    case STEP.found:
      return headline('±25 menit', `Buddy terverifikasi NIM sudah ditemukan dan bersiap ke ${placeName}.`)
    case STEP.toPlace:
      return headline('±20 menit', `Buddy sedang OTW ke ${placeName}.`)
    case STEP.atPlace:
      return headline('±12 menit', `Buddy sudah di ${placeName}, lagi antre dan membelikan pesananmu.`)
    case STEP.handover:
      return headline('±5 menit', `Buddy OTW nganter pesananmu ke ${deliveryLabel(order)}.`)
    default:
      return headline('Pesanan diterima', 'Terima kasih! Dana sudah diteruskan ke buddy.')
  }
}
