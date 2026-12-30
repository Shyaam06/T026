import type { MatchStatus } from '@/types'

/**
 * Formats verbose backend match notification strings into clean display text:
 * "{item name}: {score}% match" without modifying API payloads or state.
 */
export function formatMatchAlertTitle(title: string, message: string): string {
  const scoreMatch = message.match(/(\d+(?:\.\d+)?)\s*%/)
  const score = scoreMatch ? scoreMatch[1] : null

  const titleItemMatch = title.match(
    /potential match found for your (?:reported )?(?:lost|found)\s+(.+)$/i
  )
  const msgItemMatch = message.match(/'([^']+)'/)
  const itemName = (titleItemMatch?.[1] || msgItemMatch?.[1] || '').trim()

  if (itemName && score) {
    return `${itemName}: ${score}% match`
  }
  if (itemName) {
    return itemName
  }
  return title
}

export function getMatchStatusLabel(status?: MatchStatus | null): string {
  if (status === 'CONFIRMED') return 'Match confirmed'
  if (status === 'REJECTED') return 'Match rejected'
  return 'Potential match'
}
