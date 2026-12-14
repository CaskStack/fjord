import { createInterface } from 'node:readline'
import { respond } from './protocol.mjs'

for await (const line of createInterface({input:process.stdin,crlfDelay:Infinity})) {
  const response=respond(line)
  if (response) process.stdout.write(JSON.stringify(response)+'\n')
}
