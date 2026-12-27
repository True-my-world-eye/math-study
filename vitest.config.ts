import {availableParallelism} from 'node:os'
import {defineConfig} from 'vitest/config'

// Each worker imports a full set of lecture and exercise indexes. Leave room
// for the browser while running the same assertions and timeouts on desktop.
export default defineConfig({test:{
  include:['tests/unit/**/*.test.ts'],environment:'node',
  maxWorkers:Math.min(6,Math.max(1,availableParallelism()-1))
}})
