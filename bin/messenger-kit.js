#!/usr/bin/env node

const command = process.argv[2]

switch (command) {
  case undefined:
    await import('../dist/server/server.js')
    break

  case 'migrate': {
    const { runMigrations } = await import(
      '../dist/server/src/migrations/runner.js'
    )

    await runMigrations()
    break
  }

  case 'migrate:status': {
    const { showMigrationStatus } = await import(
      '../dist/server/src/migrations/runner.js'
    )

    await showMigrationStatus()
    break
  }

  default:
    console.error(`Unknown command: ${command}`)
    console.error('\nAvailable commands:')
    console.error('  messenger-kit')
    console.error('  messenger-kit migrate')
    console.error('  messenger-kit migrate:status')
    process.exitCode = 1
}
