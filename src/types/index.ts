export type EventType = 'sprint' | 'longJump' | 'throw' | 'relay'
export type GenderGroup = 'male' | 'female' | 'mixed'
export type AgeGroup = 'freshman' | 'sophomore' | 'junior' | 'senior' | 'teacher'
export type CheckInStatus = 'pending' | 'present' | 'substitute' | 'absent'
export type ScoringMethod = 'time' | 'distance' | 'points'

export interface Athlete {
  id: string
  name: string
  studentId: string
  team: string
  gender: GenderGroup
  ageGroup: AgeGroup
  contact?: string
}

export interface PromotionRule {
  type: 'topN' | 'percentage' | 'all'
  value: number
  description: string
}

export interface SportsEvent {
  id: string
  name: string
  type: EventType
  genderGroup: GenderGroup
  ageGroup: AgeGroup
  lanes: number
  rounds: number
  promotionRule: PromotionRule
  scoringMethod: ScoringMethod
  scoringRules: number[]
  status: 'draft' | 'pending' | 'ongoing' | 'finished'
  locked: boolean
  lockedAt?: string
  lockedBy?: string
  createdAt: string
  description?: string
}

export interface EventEntry {
  id: string
  eventId: string
  athleteId: string
  athlete: Athlete
  laneNumber?: number
  roundNumber: number
  groupNumber: number
  checkInStatus: CheckInStatus
  checkedInAt?: string
}

export interface ScoreRecord {
  id: string
  eventId: string
  eventEntryId: string
  athleteId: string
  roundNumber: number
  groupNumber: number
  laneNumber?: number
  result: number
  resultDisplay: string
  windSpeed?: number
  foulCount?: number
  attempts?: number[]
  isQualified: boolean
  rankInGroup?: number
  overallRank?: number
  scoredPoints?: number
  remark?: string
  recordedAt: string
  recorder: string
}

export interface RankingItem {
  rank: number
  athleteId: string
  athleteName: string
  team: string
  eventId: string
  eventName: string
  bestResult: number
  resultDisplay: string
  points: number
}

export interface TeamScore {
  team: string
  totalPoints: number
  goldCount: number
  silverCount: number
  bronzeCount: number
  details: RankingItem[]
}

export type ExceptionType = 'appeal' | 'replay' | 'correction'
export type ExceptionStatus = 'pending' | 'approved' | 'rejected' | 'resolved'

export interface ScoreCorrectionDiff {
  beforeResult: number
  afterResult: number
  beforeDisplay: string
  afterDisplay: string
  beforeQualified: boolean
  afterQualified: boolean
}

export interface ExceptionRecord {
  id: string
  type: ExceptionType
  eventId: string
  eventName: string
  relatedScoreId?: string
  title: string
  description: string
  applicant: string
  applicantTeam: string
  evidence?: string
  status: ExceptionStatus
  handler?: string
  resolution?: string
  createdAt: string
  handledAt?: string
  correctionDiff?: ScoreCorrectionDiff
}
