#!/usr/bin/env node
// Build `hp-cli` twice from clean target directories and compare the shipped
// binary byte-for-byte. This is the reproducibility gate for task 00-01.
//
//   npm run repro
//
// Exit code 0 means both clean builds produced an identical decoder binary.

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '')
const KEEP = process.argv.includes('--keep')
const BINARY = process.platform === 'win32' ? 'hp-cli.exe' : 'hp-cli'

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function build(targetDir) {
  // Remap the absolute checkout path so two source locations (or CI runners
  // with different workspace paths) still compile to the same bytes.
  const rustflags = [`--remap-path-prefix=${ROOT}=/build`]
  if (process.env.RUSTFLAGS) rustflags.unshift(process.env.RUSTFLAGS)

  execFileSync(
    'cargo',
    ['build', '--release', '--locked', '-p', 'hp-cli', '--target-dir', targetDir],
    {
      cwd: ROOT,
      stdio: 'inherit',
      env: {
        ...process.env,
        CARGO_INCREMENTAL: '0',
        RUSTFLAGS: rustflags.join(' '),
        SOURCE_DATE_EPOCH: '0',
      },
    },
  )

  const binary = join(targetDir, 'release', BINARY)
  if (!existsSync(binary)) {
    throw new Error(`expected build artifact at ${binary}`)
  }
  return binary
}

const dirs = []
try {
  console.log('repro: clean build #1')
  const dirA = mkdtempSync(join(tmpdir(), 'hp-repro-a-'))
  dirs.push(dirA)
  const binaryA = build(dirA)

  console.log('\nrepro: clean build #2')
  const dirB = mkdtempSync(join(tmpdir(), 'hp-repro-b-'))
  dirs.push(dirB)
  const binaryB = build(dirB)

  const hashA = sha256(binaryA)
  const hashB = sha256(binaryB)
  const size = statSync(binaryA).size

  console.log(`\n  build #1  ${hashA}  ${size} bytes`)
  console.log(`  build #2  ${hashB}  ${size} bytes`)

  if (hashA !== hashB) {
    console.error('\nrepro: FAIL — artifacts differ between clean builds')
    process.exitCode = 1
  } else {
    console.log('\nrepro: PASS — artifacts are byte-identical')
  }
} finally {
  if (!KEEP) {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
  } else if (dirs.length) {
    console.log(`\nrepro: kept ${dirs.join(', ')}`)
  }
}
