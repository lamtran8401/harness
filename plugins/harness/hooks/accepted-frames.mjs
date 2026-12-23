// The accepted frame of a change: the types, the main flow and the screen that the owner committed.
import { execFileSync } from 'node:child_process'
import { basename, dirname } from 'node:path'

const FRAME_FILE = /\.(types|flow)\.ts$|\.screen\.tsx$/

const git = (folder, ...args) => execFileSync('git', ['-C', folder, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

// a frame with open changes is already in the owner's hands, so only the first edit after a commit counts
export const isAcceptedFrame = (path) => {
  if (!FRAME_FILE.test(path)) return false
  const name = basename(path)
  try {
    return git(dirname(path), 'ls-tree', '--name-only', 'HEAD', '--', name) !== '' && git(dirname(path), 'status', '--porcelain', '--', name) === ''
  } catch {
    return false // a new folder, or no git repo
  }
}
