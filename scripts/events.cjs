const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomUUID, createHash } = require('node:crypto');

const leaseMs = 30 * 60 * 1000;
const configPath = process.env.RGB_KEYBOARD_CONFIG || path.join(__dirname, '..', 'local.json');
const eventActions = {
  codex: {
    UserPromptSubmit: 'start', PreModelRequest: 'refresh', PostToolUse: 'refresh',
    Stop: 'end', Interrupt: 'end', SessionEnd: 'end',
  },
  claude: {
    UserPromptSubmit: 'start', PreToolUse: 'refresh', PostToolUse: 'refresh',
    Stop: 'end', StopFailure: 'end', Interrupt: 'end', SessionEnd: 'end',
  },
  hermes: { pre_llm_call: 'start', post_tool_call: 'refresh', on_session_end: 'end' },
};

function settings() {
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return {};
  }
}

function markerDirectory(config = settings()) {
  if (config.markerDirectory) return config.markerDirectory;
  if (config.vgnDirectory && config.backend === 'vgn') {
    return path.join(config.vgnDirectory, 'codex-busy');
  }
  return path.join(os.homedir(), '.rgb-keyboard', 'busy');
}

function signal(source, action, session, profile = '') {
  if (!['start', 'refresh', 'end'].includes(action) || typeof session !== 'string' || !session) return;
  const directory = markerDirectory();
  const id = createHash('sha256').update(JSON.stringify([source, profile, session])).digest('hex');
  const file = path.join(directory, source + '-' + id + '.json');

  if (action === 'start') {
    fs.mkdirSync(directory, { recursive: true });
    const temporary = file + '.' + randomUUID() + '.tmp';
    try {
      fs.writeFileSync(temporary, '{}');
      fs.renameSync(temporary, file);
    } finally {
      fs.rmSync(temporary, { force: true });
    }
    return;
  }

  try {
    if (action === 'end') fs.unlinkSync(file);
    else fs.utimesSync(file, new Date(), new Date());
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function activeCount(config = settings()) {
  let entries;
  const directory = markerDirectory(config);
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return 0;
    throw error;
  }
  let count = 0;
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    try {
      const timestamp = fs.statSync(path.join(directory, entry.name)).mtimeMs;
      if (Date.now() - timestamp < leaseMs) count++;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return count;
}

function hook(source, payload) {
  const action = eventActions[source]?.[payload.hook_event_name];
  if (source === 'codex' && (payload.agent_id || payload.agent_type)) return;
  signal(source, action, payload.session_id ?? payload.extra?.session_id, payload.profile);
}

if (require.main === module) {
  try {
    const source = process.argv[2];
    if (source === 'manual') signal(source, process.argv[3], process.argv[4]);
    else hook(source, JSON.parse(fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, '')));
  } catch (error) {
    process.stderr.write('RGB keyboard hook: ' + error.message + '\n');
    if (process.argv[2] === 'manual') process.exitCode = 1;
  }
}
module.exports = { activeCount, configPath, hook, markerDirectory, settings, signal };

