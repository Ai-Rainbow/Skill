const path = require('node:path');

const source = process.argv[2];
const hookScript = path.join(__dirname, 'events.cjs');
const command = [process.execPath, hookScript].map(value => '"' + value.replace(/\\/g, '/') + '"').join(' ') + ' ' + source;
const groups = {
  codex: ['UserPromptSubmit', 'PreModelRequest', 'PostToolUse', 'Stop', 'Interrupt', 'SessionEnd'],
  claude: ['UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'Stop', 'StopFailure', 'Interrupt', 'SessionEnd'],
  hermes: ['pre_llm_call', 'post_tool_call', 'on_session_end'],
};
const events = groups[source];
if (!events) {
  console.error('Usage: hooks-config.cjs codex|claude|hermes');
  process.exit(1);
}
if (source === 'hermes') {
  console.log('hooks:');
  for (const event of events) {
    console.log('  ' + event + ':');
    console.log("    - command: '" + command.replace(/'/g, "''") + "'");
    console.log('      timeout: 2');
  }
} else {
  const hooks = Object.fromEntries(events.map(event => [event, [{
    hooks: [{ type: 'command', command, timeout: 3 }],
  }]]));
  console.log(JSON.stringify({ hooks }, null, 2));
}

