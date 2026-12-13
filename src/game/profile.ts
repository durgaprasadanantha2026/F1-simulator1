import { AI_RIVALS, normalizeDifficulty } from './ai'
import { CONSTRUCTOR_MAP, DEFAULT_UPGRADES, getUpgradeCost, MAX_UPGRADE_LEVEL, pointsForPosition } from './constructors'
import { encodeGhostLap } from './ghost'
import { TRACK_DEF_MAP, TRACK_ORDER } from './tracks'
import { RACE_BOARD_LAPS } from './boards'
import { CIRCUIT_LAYOUT, migrateCircuitLayout } from './profile-merge'
import type {
  CampaignStanding,
  ChampionshipState,
  ConstructorId,
  DailyContract,
  GhostLap,
  PlayerProfile,
  RaceSummary,
  TrackId,
  UpgradeStat,
} from './types'

const STORAGE_KEY = 'apex-gp:profile:v1'

export function todayDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function buildDailyContract(dateKey: string): DailyContract {
  let hash = 0
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0
  }
  const trackId = TRACK_ORDER[hash % TRACK_ORDER.length]
  const def = TRACK_DEF_MAP[trackId]
  return {
    dateKey,
    trackId,
    targetLapMs: Math.round(def.targetLapMs * 1.07),
    rewardCredits: 320,
    completed: false,
  }
}

export function formatLapTime(ms: number | null): string {
  if (ms === null || ms === undefined) return '---'
  const m = Math.floor(ms / 60_000)
  const s = Math.floor((ms % 60_000) / 1_000)
  const msRem = Math.round(ms % 1_000)
  return `${m}:${s.toString().padStart(2, '0')}.${msRem.toString().padStart(3, '0')}`
}

export function formatGap(ms: number | null): string {
  if (ms === null || ms === undefined) return '---'
  const seconds = Math.floor(ms / 1_000)
  if (seconds < 60) return `+${(ms / 1_000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = Math.floor((ms % 60_000) / 1_000)
  return `+${m}:${s.toString().padStart(2, '0')}`
}

export function createFreshChampionship(
  playerId: string,
  playerName: string,
  playerConstructor: ConstructorId,
): ChampionshipState {
  const standings: CampaignStanding[] = [
    {
      id: playerId,
      name: playerName,
      tag: playerName.slice(0, 3).toUpperCase() || 'YOU',
      constructorId: playerConstructor,
      points: 0,
      wins: 0,
      isPlayer: true,
    },
    ...AI_RIVALS.slice(0, 9).map((r) => ({
      id: r.id,
      name: r.displayName,
      tag: r.tag,
      constructorId: r.constructorId,
      points: 0,
      wins: 0,
      isPlayer: false,
    })),
  ]
  return {
    active: true,
    roundIndex: 0,
    completedTracks: [],
    standings,
    championAwarded: false,
  }
}

export function createDefaultProfile(playerId = 'local', playerName = 'Driver', existingChampionship?: ChampionshipState): PlayerProfile {
  const today = todayDateKey()
  const champ = existingChampionship ?? createFreshChampionship(playerId, playerName, 'apex')
  return {
    credits: 300,
    xp: 0,
    selectedConstructor: 'apex',
    unlockedConstructors: ['apex'],
    upgrades: { ...DEFAULT_UPGRADES },
    bestLaps: {},
    personalGhosts: {},
    bestRaces: {},
    bestSeasonPoints: 0,
    championship: champ,
    racesCompleted: 0,
    wins: 0,
    podiums: 0,
    streakDays: 1,
    lastPlayDate: today,
    dailyContract: buildDailyContract(today),
    circuitLayout: CIRCUIT_LAYOUT,
    settings: {
      camera: 'chase',
      muted: false,
      musicEnabled: false,
      autoAccelMobile: true,
      arcadeDrs: true,
      mouseSteering: false,
      showSteeringWheel: false,
      difficulty: 'normal',
    },
  }
}

export function loadLocalProfile(playerId: string, playerName: string): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultProfile(playerId, playerName)
    const parsed = JSON.parse(raw) as PlayerProfile
    return normalizeProfile(parsed, playerId, playerName)
  } catch {
    return createDefaultProfile(playerId, playerName)
  }
}

export function saveLocalProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // ignore quota / privacy errors
  }
}

export function normalizeProfile(
  raw: PlayerProfile | Record<string, unknown> | null | undefined,
  playerId = 'local',
  playerName = 'Driver',
): PlayerProfile {
  const fresh = createDefaultProfile(playerId, playerName)
  if (!raw || typeof raw !== 'object') return fresh
  
  const rec = migrateCircuitLayout(raw as Record<string, unknown>) as unknown as PlayerProfile
  
  return {
    credits: typeof rec.credits === 'number' ? rec.credits : fresh.credits,
    xp: typeof rec.xp === 'number' ? rec.xp : fresh.xp,
    selectedConstructor: rec.selectedConstructor ?? fresh.selectedConstructor,
    unlockedConstructors: Array.isArray(rec.unlockedConstructors) && rec.unlockedConstructors.length ? (rec.unlockedConstructors as ConstructorId[]) : fresh.unlockedConstructors,
    upgrades: rec.upgrades && typeof rec.upgrades === 'object' ? { ...fresh.upgrades, ...rec.upgrades } : fresh.upgrades,
    bestLaps: rec.bestLaps && typeof rec.bestLaps === 'object' ? rec.bestLaps as Partial<Record<TrackId, number>> : {},
    personalGhosts: rec.personalGhosts && typeof rec.personalGhosts === 'object' ? rec.personalGhosts as Partial<Record<TrackId, string>> : {},
    bestRaces: rec.bestRaces && typeof rec.bestRaces === 'object' ? rec.bestRaces as Partial<Record<TrackId, number>> : {},
    bestSeasonPoints: typeof rec.bestSeasonPoints === 'number' ? rec.bestSeasonPoints : 0,
    championship: rec.championship && typeof rec.championship === 'object' ? rec.championship as ChampionshipState : fresh.championship,
    racesCompleted: typeof rec.racesCompleted === 'number' ? rec.racesCompleted : 0,
    wins: typeof rec.wins === 'number' ? rec.wins : 0,
    podiums: typeof rec.podiums === 'number' ? rec.podiums : 0,
    streakDays: typeof rec.streakDays === 'number' ? rec.streakDays : 1,
    lastPlayDate: typeof rec.lastPlayDate === 'string' ? rec.lastPlayDate : fresh.lastPlayDate,
    dailyContract: rec.dailyContract && typeof rec.dailyContract === 'object' ? rec.dailyContract as DailyContract : fresh.dailyContract,
    circuitLayout: typeof rec.circuitLayout === 'number' ? rec.circuitLayout : CIRCUIT_LAYOUT,
    settings: {
      camera: rec.settings?.camera ?? 'chase',
      muted: rec.settings?.muted ?? false,
      musicEnabled: rec.settings?.musicEnabled ?? false,
      autoAccelMobile: rec.settings?.autoAccelMobile ?? true,
      arcadeDrs: rec.settings?.arcadeDrs ?? true,
      mouseSteering: rec.settings?.mouseSteering ?? false,
      showSteeringWheel: rec.settings?.showSteeringWheel ?? false,
      difficulty: normalizeDifficulty(rec.settings?.difficulty),
    },
    legacyBestLaps: rec.legacyBestLaps && typeof rec.legacyBestLaps === 'object' ? rec.legacyBestLaps as Partial<Record<TrackId, number>> : undefined,
    legacyBestRaces: rec.legacyBestRaces && typeof rec.legacyBestRaces === 'object' ? rec.legacyBestRaces as Partial<Record<TrackId, number>> : undefined,
    savedAt: typeof rec.savedAt === 'number' ? rec.savedAt : undefined,
    ownerId: typeof rec.ownerId === 'string' ? rec.ownerId : playerId,
  }
}

export function unlockConstructor(
  profile: PlayerProfile,
  constructorId: ConstructorId,
): { ok: boolean; error?: string } {
  const def = CONSTRUCTOR_MAP[constructorId]
  if (!def) return { ok: false, error: 'Unknown constructor.' }
  if (profile.unlockedConstructors.includes(constructorId)) {
    profile.selectedConstructor = constructorId
    return { ok: true }
  }
  if (def.championshipUnlock) return { ok: false, error: 'Win the Season to unlock the Hyper Prototype.' }
  if (profile.credits < def.unlockCost) return { ok: false, error: `Need ${def.unlockCost} credits.` }
  profile.credits -= def.unlockCost
  profile.unlockedConstructors.push(constructorId)
  profile.selectedConstructor = constructorId
  return { ok: true }
}

export function purchaseUpgrade(
  profile: PlayerProfile,
  stat: UpgradeStat,
): { ok: boolean; level: number; error?: string } {
  const current = profile.upgrades[stat] ?? 0
  if (current >= MAX_UPGRADE_LEVEL) return { ok: false, level: current, error: 'Already maxed out.' }
  const cost = getUpgradeCost(stat, current)
  if (cost === null) return { ok: false, level: current, error: 'Already maxed out.' }
  if (profile.credits < cost) return { ok: false, level: current, error: `Need ${cost} credits.` }
  profile.credits -= cost
  profile.upgrades[stat] = current + 1
  return { ok: true, level: current + 1 }
}

export function applyRaceResultToProfile(
  profile: PlayerProfile,
  rawSummary: RaceSummary,
  latestGhost: GhostLap | null,
): RaceSummary {
  const enriched: RaceSummary = { ...rawSummary }
  const trackId = rawSummary.trackId
  const isCampaign = rawSummary.mode === 'campaign'

  // Lifetime counters
  profile.racesCompleted = (profile.racesCompleted ?? 0) + 1
  if (rawSummary.position === 1) profile.wins = (profile.wins ?? 0) + 1
  if (rawSummary.position <= 3) profile.podiums = (profile.podiums ?? 0) + 1
  profile.credits = (profile.credits ?? 0) + rawSummary.creditsEarned
  profile.xp = (profile.xp ?? 0) + 120 + rawSummary.pointsEarned * 14

  // Best laps
  enriched.newPersonalBest = false
  if (rawSummary.bestLapMs !== null) {
    profile.bestLaps = profile.bestLaps ?? {}
    const prev = profile.bestLaps[trackId]
    if (prev === undefined || rawSummary.bestLapMs < prev) {
      profile.bestLaps[trackId] = rawSummary.bestLapMs
      enriched.newPersonalBest = true
      if (latestGhost) {
        profile.personalGhosts = profile.personalGhosts ?? {}
        profile.personalGhosts[trackId] = encodeGhostLap(latestGhost)
      }
    }
  }

  // Best full race (RACE_BOARD_LAPS laps)
  enriched.newRaceBest = false
  if (rawSummary.laps === RACE_BOARD_LAPS) {
    profile.bestRaces = profile.bestRaces ?? {}
    const prev = profile.bestRaces[trackId]
    if (prev === undefined || rawSummary.totalTimeMs < prev) {
      profile.bestRaces[trackId] = rawSummary.totalTimeMs
      enriched.newRaceBest = true
    }
  }

  // Daily contract
  enriched.dailyContractCompleted = false
  const today = todayDateKey()
  if (profile.dailyContract && profile.dailyContract.dateKey !== today) {
    profile.dailyContract = buildDailyContract(today)
  }
  if (
    profile.dailyContract &&
    profile.dailyContract.trackId === trackId &&
    !profile.dailyContract.completed &&
    rawSummary.bestLapMs !== null &&
    rawSummary.bestLapMs <= profile.dailyContract.targetLapMs
  ) {
    profile.dailyContract.completed = true
    profile.credits += profile.dailyContract.rewardCredits
    enriched.dailyContractCompleted = true
  }

  // Championship (Season)
  enriched.championshipWon = false
  enriched.unlockedHyper = false
  if (isCampaign && profile.championship) {
    const champ = profile.championship
    // Apply points for every finisher
    for (const s of rawSummary.standings) {
      const points = Math.max(0, s.points) || pointsForPosition(s.position)
      const row = champ.standings.find((c) => c.id === s.id)
      if (row) {
        row.points += points
        if (s.position === 1) row.wins += 1
        row.constructorId = s.constructorId
        row.name = s.name
      } else {
        champ.standings.push({
          id: s.id,
          name: s.name,
          tag: s.tag,
          constructorId: s.constructorId,
          points,
          wins: s.position === 1 ? 1 : 0,
          isPlayer: s.isPlayer,
        })
      }
    }
    if (!champ.completedTracks.includes(trackId)) {
      champ.completedTracks.push(trackId)
    }
    champ.roundIndex = Math.min(TRACK_ORDER.length - 1, champ.completedTracks.length)
    
    const playerStanding = champ.standings.find((c) => c.isPlayer)
    if (playerStanding) {
      profile.bestSeasonPoints = Math.max(profile.bestSeasonPoints ?? 0, playerStanding.points)
      
      const sorted = [...champ.standings].sort((a, b) => b.points - a.points || b.wins - a.wins)
      const isDone = champ.completedTracks.length >= TRACK_ORDER.length
      if (isDone && sorted[0]?.isPlayer && !champ.championAwarded) {
        champ.championAwarded = true
        enriched.championshipWon = true
        if (!profile.unlockedConstructors.includes('hyper')) {
          profile.unlockedConstructors.push('hyper')
          enriched.unlockedHyper = true
        }
      }
    }
  }

  profile.savedAt = Date.now()
  return enriched
}
