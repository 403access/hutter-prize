#!/usr/bin/env node
// Collect native build telemetry and (optionally) fail the build when a hard
// budget is exceeded.
//
//   npm run telemetry                  # human-readable + JSON on stdout
//   npm run telemetry -- --json out.json --summary "$GITHUB_STEP_SUMMARY"
//   npm run gate:budget                # exit 1 if the decoder binary is too big
//
// Archive size is reported as null until the `.hp` container lands (task 04-01);
// peak RSS / CPU are informational here and become hard gates in task 05-02.

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '')
const BINARY = join(ROOT, 'target', 'release', process.platform === 'win32' ? 'hp-cli.exe' : 'hp-cli')

const BUDGETS = {
  // Hard budget: the decoder/CLI binary counts into the score.
  decoderBinaryBytes: 2_500_000,
  // Contest limits, reported now and enforced against a full run in task 05-02.
  peakRssBytes: 6 * 1024 ** 3,
  cpuSeconds: 35 * 3600,
  archiveBytes: 100_424_672,
}

const options = parseArgs(process.argv.slice(2))

function parseArgs(argv) {
  const parsed = { jsonPath: null, summaryPath: null, gate: false }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--json') parsed.jsonPath = argv[++i] ?? null
    else if (arg === '--summary') parsed.summaryPath = argv[++i] ?? null
    else if (arg === '--gate') parsed.gate = true
    else if (arg === '--help' || arg === '-h') {
      console.log('usage: node scripts/telemetry.mjs [--json <path>] [--summary <path>] [--gate]')
      process.exit(0)
    } else {
      throw new Error(`unknown argument: ${arg}`)
    }
  }
  return parsed
}

function commandVersion(command, args = ['--version']) {
  try {
    return execFileSync(command, args, { cwd: ROOT, encoding: 'utf8' }).trim()
  } catch {
    return 'unavailable'
  }
}

function ensureBuilt() {
  execFileSync('cargo', ['build', '--release', '--locked', '-p', 'hp-cli'], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, SOURCE_DATE_EPOCH: '0' },
  })
  if (!existsSync(BINARY)) throw new Error(`missing build artifact: ${BINARY}`)
}

function measureWorkload() {
  const started = process.hrtime.bigint()
  const fallback = () => {
    const result = spawnSync(BINARY, ['selftest'], { encoding: 'utf8' })
    const wallSeconds = Number(process.hrtime.bigint() - started) / 1e9
    return {
      exitCode: result.status ?? 1,
      peakRssBytes: null,
      cpuSeconds: null,
      wallSeconds,
      stdout: (result.stdout ?? '').trim(),
      stderr: (result.stderr ?? '').trim(),
    }
  }

  const timeBin = '/usr/bin/time'
  if (!existsSync(timeBin)) return fallback()

  const darwin = process.platform === 'darwin'
  const result = spawnSync(timeBin, darwin ? ['-l', BINARY, 'selftest'] : ['-v', BINARY, 'selftest'], {
    encoding: 'utf8',
  })
  const stderr = result.stderr ?? ''
  const wallSeconds = Number(process.hrtime.bigint() - started) / 1e9

  let peakRssBytes = null
  let cpuSeconds = null
  if (darwin) {
    const rss = stderr.match(/^\s*(\d+)\s+maximum resident set size$/m)
    const cpu = stderr.match(/^\s*([\d.]+)\s+real\s+([\d.]+)\s+user\s+([\d.]+)\s+sys$/m)
    if (rss) peakRssBytes = Number(rss[1])
    if (cpu) cpuSeconds = Number(cpu[2]) + Number(cpu[3])
  } else {
    const rss = stderr.match(/Maximum resident set size \(kbytes\):\s*(\d+)/)
    const user = stderr.match(/User time \(seconds\):\s*([\d.]+)/)
    const system = stderr.match(/System time \(seconds\):\s*([\d.]+)/)
    if (rss) peakRssBytes = Number(rss[1]) * 1024
    if (user && system) cpuSeconds = Number(user[1]) + Number(system[1])
  }

  if (peakRssBytes === null || cpuSeconds === null) {
    const fallbackResult = fallback()
    return {
      ...fallbackResult,
      peakRssBytes: peakRssBytes ?? fallbackResult.peakRssBytes,
      cpuSeconds: cpuSeconds ?? fallbackResult.cpuSeconds,
    }
  }

  return {
    exitCode: result.status ?? 1,
    peakRssBytes,
    cpuSeconds,
    wallSeconds,
    stdout: (result.stdout ?? '').trim(),
    stderr,
  }
}

function formatBytes(bytes) {
  if (bytes === null || bytes === undefined) return 'n/a'
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(unit === 0 ? 0 : 2)} ${units[unit]}`
}

function formatSeconds(seconds) {
  if (seconds === null || seconds === undefined) return 'n/a'
  return `${seconds.toFixed(3)} s`
}

function measureArchive() {
  const dir = mkdtempSync(join(tmpdir(), 'hp-telemetry-'))
  const samplePath = join(dir, 'sample.xml')
  const archivePath = join(dir, 'sample.hp')
  const sample = `<?xml version="1.0"?>\n<mediawiki><page><title>Telemetry</title><revision><text>{{Infobox test|year=2026}}\n== Rules ==\nThe [[Hutter Prize|contest]] rewards compression.\n* Item 1\n* Item 2\n* Item 3\n* Item 4\n* Item 5\n</text></revision></page></mediawiki>\n`.repeat(20)
  writeFileSync(samplePath, sample)
  const result = spawnSync(
    BINARY,
    ['compress', '--in', samplePath, '--out', archivePath, '--bits', '12', '--mode', 'structured', '--no-verify'],
    { encoding: 'utf8' },
  )
  try {
    if (result.status !== 0 || !existsSync(archivePath)) {
      return { bytes: null, originalBytes: sample.length, ratio: null, status: 'failed' }
    }
    const bytes = statSync(archivePath).size
    return {
      bytes,
      originalBytes: sample.length,
      ratio: bytes / sample.length,
      status: 'ok',
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function status(pass) {
  return pass ? 'pass' : 'FAIL'
}

ensureBuilt()

const binaryBytes = statSync(BINARY).size
const workload = measureWorkload()
const archive = measureArchive()

const binaryOk = binaryBytes <= BUDGETS.decoderBinaryBytes && workload.exitCode === 0
const telemetry = {
  schema: 'hutter-prize/telemetry@1',
  generatedAt: new Date().toISOString(),
  commit: process.env.GITHUB_SHA ?? null,
  toolchain: {
    rustc: commandVersion('rustc'),
    cargo: commandVersion('cargo'),
    node: process.version,
    platform: `${process.platform}-${process.arch}`,
  },
  artifacts: {
    decoderBinaryBytes: binaryBytes,
    decoderBinary: formatBytes(binaryBytes),
  },
  archive: {
    ...archive,
    note: 'deterministic structured sample; full enwik9 run is not part of CI',
  },
  workload: {
    name: 'hp-cli selftest',
    ...workload,
    stdout: undefined,
    stderr: undefined,
    peakRss: formatBytes(workload.peakRssBytes),
    cpu: formatSeconds(workload.cpuSeconds),
    wall: formatSeconds(workload.wallSeconds),
  },
  budgets: {
    decoderBinaryBytes: {
      limit: BUDGETS.decoderBinaryBytes,
      actual: binaryBytes,
      enforced: true,
      passed: binaryBytes <= BUDGETS.decoderBinaryBytes,
    },
    peakRssBytes: {
      limit: BUDGETS.peakRssBytes,
      actual: workload.peakRssBytes,
      enforced: false,
      note: 'full-corpus gate lands in task 05-02',
    },
    cpuSeconds: {
      limit: BUDGETS.cpuSeconds,
      actual: workload.cpuSeconds,
      enforced: false,
      note: 'full-corpus gate lands in task 05-02',
    },
    archiveBytes: {
      limit: BUDGETS.archiveBytes,
      actual: archive.bytes,
      enforced: false,
      note: 'sample archive only; full enwik9 gate lands in task 05-02',
    },
  },
  gate: {
    commanded: options.gate,
    passed: binaryOk,
  },
}

const summary = `### Native telemetry

| Metric | Value | Budget | Status |
| --- | ---: | ---: | :---: |
| Decoder binary | ${telemetry.artifacts.decoderBinary} (${binaryBytes} B) | ${formatBytes(BUDGETS.decoderBinaryBytes)} | ${status(binaryBytes <= BUDGETS.decoderBinaryBytes)} |
| Sample archive | ${archive.bytes === null ? 'failed' : `${formatBytes(archive.bytes)} (${(archive.ratio * 100).toFixed(2)}% of ${formatBytes(archive.originalBytes)})`} | ${formatBytes(BUDGETS.archiveBytes)} | ${archive.status === 'ok' ? 'info' : 'FAIL'} |
| Peak RSS (selftest) | ${formatBytes(workload.peakRssBytes)} | ${formatBytes(BUDGETS.peakRssBytes)} | info |
| CPU time (selftest) | ${formatSeconds(workload.cpuSeconds)} | ${formatSeconds(BUDGETS.cpuSeconds)} | info |
| Wall time (selftest) | ${formatSeconds(workload.wallSeconds)} | — | info |
| Selftest digest | \`${(workload.stdout || 'n/a').replaceAll('\n', ' · ')}\` | — | ${status(workload.exitCode === 0)} |

Toolchain: \`${telemetry.toolchain.rustc}\` · \`${telemetry.toolchain.node}\` · \`${telemetry.toolchain.platform}\`
`

console.log(summary)

if (options.jsonPath) {
  mkdirSync(dirname(options.jsonPath), { recursive: true })
  writeFileSync(options.jsonPath, `${JSON.stringify(telemetry, null, 2)}\n`)
  console.log(`telemetry: wrote ${options.jsonPath}`)
}

if (options.summaryPath) {
  mkdirSync(dirname(options.summaryPath), { recursive: true })
  writeFileSync(options.summaryPath, `${summary}\n`, { flag: 'a' })
  console.log(`telemetry: appended ${options.summaryPath}`)
}

if (workload.exitCode !== 0) {
  console.error(`telemetry: selftest failed with exit code ${workload.exitCode}`)
  process.exitCode = 1
}

if (options.gate && !binaryOk) {
  console.error(
    `telemetry: FAIL — decoder binary ${binaryBytes} B exceeds ${BUDGETS.decoderBinaryBytes} B`,
  )
  process.exitCode = 1
}
