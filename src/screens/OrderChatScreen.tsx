import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppState, useBuddy, useOrder, usePlace } from '../state/AppState'
import { ORDER_QUICK_REPLIES } from '../lib/orderChat'
import { ROUTES } from '../routes'
import { ORDER_TYPE_LABEL, currentStepLabel, orderCode } from './order/orderText'
import { ChatRoom } from './chat/ChatRoom'
import { NotFoundScreen } from './parts/ui'

const CLOSED_NOTE: Record<string, string> = {
  selesai: 'Pesanan sudah selesai. Chat ditutup.',
  dibatalkan: 'Pesanan dibatalkan. Chat ditutup.',
  menunggu_bayar: 'Chat dibuka setelah pembayaran berhasil.',
}

/** Pemesan → buddy chat for one order (Lacak Pesanan → ikon chat). */
export function OrderChatScreen() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { actions } = useAppState()
  const order = useOrder(orderId)
  const buddy = useBuddy(order?.buddyId)
  const place = usePlace(order?.placeId)
  const chatLength = order?.chat?.length ?? 0

  // Everything on screen counts as read (also messages that arrive while it is open).
  useEffect(() => {
    if (order) actions.markOrderChatSeen(order.id)
  }, [order?.id, chatLength, actions])

  if (!order) {
    return <NotFoundScreen title="Chat Buddy" message="Pesanan ini tidak ditemukan. Mungkin data demo sudah di-reset." />
  }

  const buddyName = buddy?.name ?? 'Buddy'
  return (
    <ChatRoom
      title={buddyName}
      subtitle={`${orderCode(order)} · ${ORDER_TYPE_LABEL[order.type]}${place ? ` · ${place.name}` : ''}`}
      otherName={buddyName}
      messages={order.chat ?? []}
      me="pemesan"
      onSend={(text) => actions.sendOrderChat(order.id, text)}
      onBack={() => navigate(ROUTES.track(order.id), { replace: true })}
      quickReplies={ORDER_QUICK_REPLIES[order.type]}
      closedNote={order.status === 'aktif' ? null : (CLOSED_NOTE[order.status] ?? 'Chat ditutup.')}
      status={order.status === 'aktif' ? `Status: ${currentStepLabel(order)}` : undefined}
    />
  )
}
