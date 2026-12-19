import os from 'node:os';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const bundled = fileURLToPath(new URL('../../', import.meta.url));
const defaultSkillDirectory = path.join(
  process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'skills', 'rgb-keyboard',
);
const skillDirectory = process.env.RGB_KEYBOARD_SKILL_DIR
  || (existsSync(path.join(bundled, 'SKILL.md')) ? bundled : defaultSkillDirectory);
const { signal } = require(path.join(skillDirectory, 'scripts', 'events.cjs'));

const completed = new Set([
  'session.execution.succeeded', 'session.execution.failed',
  'session.execution.interrupted', 'session.deleted',
]);

export default {
  id: 'rgb-keyboard',
  async setup(ctx) {
    const directory = ctx.location?.directory;
    const controller = new AbortController();
    const running = new Set();
    const mark = (action, sessionID) => {
      try {
        signal('opencode', action, sessionID);
      } catch (error) {
        console.warn('RGB keyboard: ' + error.message);
      }
    };

    const heartbeat = setInterval(() => {
      for (const sessionID of running) mark('refresh', sessionID);
    }, 60000);
    heartbeat.unref?.();

    function clear() {
      clearInterval(heartbeat);
      for (const sessionID of running) mark('end', sessionID);
      running.clear();
    }

    void (async () => {
      try {
        for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
          const location = event.location?.directory;
          if (directory && location && directory !== location) continue;
          const sessionID = event.data?.sessionID;
          if (!sessionID) continue;
          if (event.type === 'session.execution.started') {
            running.add(sessionID);
            mark('start', sessionID);
          } else if (completed.has(event.type) && running.delete(sessionID)) {
            mark('end', sessionID);
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) console.warn('RGB keyboard event stream: ' + error.message);
      } finally {
        clear();
      }
    })();

    return () => {
      controller.abort();
      clear();
    };
  },
};

