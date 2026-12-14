import { useNavigate, useParams } from 'react-router-dom'
import { useAppState } from '../state/AppState'
import { BUDDY_QUICK_REPLIES, customerName } from '../lib/orderChat'
import { ROUTES } from '../routes'
import { ChatRoom } from './chat/ChatRoom'
import { NotFoundScreen } from './parts/ui'

/** Mode Buddy → chat with the student who ordered (replies are simulated). */
export function BuddyChatScreen() {
  const { requestId } = useParams()
  const navigate = useNavigate()
  const { state, actions } = useAppState()
  const request = state.buddy.requests.find((r) => r.id === requestId)

  if (!request) {
    return <NotFoundScreen title="Chat Pemesan" message="Order ini sudah selesai atau tidak ditemukan." />
  }

  const name = customerName(request)
  return (
    <ChatRoom
      tone="dark"
      title={name}
      subtitle={`Pemesan · ${request.title}`}
      otherName={name}
      messages={request.chat ?? []}
      me="buddy"
      onSend={(text) => actions.sendRequestChat(request.id, text)}
      onBack={() => navigate(ROUTES.buddy, { replace: true })}
      quickReplies={BUDDY_QUICK_REPLIES}
      closedNote={request.status === 'diterima' ? null : 'Terima order dulu untuk mulai chat.'}
    />
  )
}
