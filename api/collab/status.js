// GET /api/collab/status -> { live, closed }
// live: false means Supabase isn't connected yet, so the page runs in preview mode and says so.
import { json } from '../_lib/clients.js'
import { live } from '../_lib/collab.js'
import { isClosed } from '../../src/collab/event.js'

export function GET() {
  return json({ live: live(), closed: isClosed() })
}
