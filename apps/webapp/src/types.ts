export interface Enwik9Record {
  author: string
  date: string
  program: string
  totalBytes: number
  compressionFactor: number
  bpc: number
  improvementPercent: number
  awardEUR: number
  status: string
  ram: string
  time: string
}

export interface Enwik8Record {
  author: string
  date: string
  program: string
  totalBytes: number
  compressionFactor: number
  status: string
  awardEUR: number
}

export interface Corpus {
  enwik8: { bytes: number; mb: number; description: string }
  enwik9: { bytes: number; mb: number; description: string }
}

export interface Rules {
  ramLimitGB: number
  cpuTimeLimitHours: number
  hddLimitGB: number
  singleCpuCore: boolean
  noGPU: boolean
  minImprovementPercent: number
  totalPrizeEUR: number
  minPrizeEUR: number
  scoreDefinition: string
  prizeFormula: string
}

export interface CurrentRecord {
  author: string
  date: string
  program: string
  totalBytes: number
  compressionFactor: number
  bpc: number
  improvementPercent: number
  awardEUR: number
  ram: string
  time: string
  sponsor: string
}

export interface NextTarget {
  bytesForOnePercent: number
  bytesForSevenPercent: number
  bytesForTenPercent: number
  bytesForFifteenPercent: number
}

export interface HutterData {
  meta: { title: string; source: string; description: string; note: string }
  corpus: Corpus
  rules: Rules
  currentRecord: CurrentRecord
  nextTarget: NextTarget
  enwik9Records: Enwik9Record[]
  enwik8Records: Enwik8Record[]
}
