'use strict'
// boot-restore v0.6：resume 显式传 agentOptions.agentPreset（rc.7 要求 deployment 段装配）
// v0.5 基础上加一行；preset id = code（值班会话默认 preset）
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const LOG = path.join(os.homedir(), '.dsh', 'boot-restore.log')
function log(msg) {
  try { fs.appendFileSync(LOG, new Date().toISOString() + ' ' + msg + '\n') } catch {}
}

exports.name = 'boot-restore'
exports.inject = ['agents']
exports.apply = function (ctx) {
  log('apply v0.6 start')
  const cfgPath = path.join(os.homedir(), '.dsh', 'boot-restore.json')
  const readSessionId = () => {
    try { return JSON.parse(fs.readFileSync(cfgPath, 'utf8')).sessionId } catch { return null }
  }
  const tryResume = async (attempt) => {
    const sessionId = readSessionId()
    if (!sessionId || typeof sessionId !== 'string') { log('no valid config, give up'); return }
    log('try #' + attempt + ' resume ' + sessionId + ' agents=' + (ctx.agents ? 'present' : 'MISSING'))
    try {
      const handle = await ctx.agents.resume({
        resumeSessionId: sessionId,
        agentOptions: { agentPreset: 'code' }
      })
      log('resume OK: ' + sessionId + ' handle=' + (handle && handle.id))
    } catch (err) {
      const msg = err && err.message ? err.message : String(err)
      if (msg.indexOf('while it is live') !== -1) { log('already live (skip, OK)'); return }
      log('resume FAILED #' + attempt + ': ' + msg)
      if (attempt < 3) {
        setTimeout(() => { tryResume(attempt + 1) }, 20000)
      } else {
        log('give up after 3 attempts')
      }
    }
  }
  setTimeout(() => { tryResume(1) }, 10000)
}
