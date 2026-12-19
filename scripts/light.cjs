const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { activeCount, configPath, markerDirectory, settings } = require('./events.cjs');
const { localActivity } = require('./windows-activity.cjs');

const vgn = (config, action) => {
  if (!config.vgnDirectory) throw new Error('Set vgnDirectory in local.json.');
  const script = path.join(config.vgnDirectory, 'vgn-light.js');
  return execFileSync(process.execPath, [script, action], {
    timeout: 10000, windowsHide: true, encoding: 'utf8',
  }).trim();
};

function chooseKeyboard(keyboards, identity) {
  if (!identity?.name) throw new Error('Set openrgb.name to the exact name shown by devices.');
  const matches = keyboards.filter(device => device.name === identity.name
    && (!identity.serial || identity.serial === device.serial)
    && (!identity.location || identity.location === device.location));
  if (matches.length !== 1) throw new Error('Select one keyboard using its exact name and, if needed, serial or location.');
  return matches[0];
}

async function openrgb(config, action) {
  const { Client, utils } = require('openrgb-sdk');
  const port = config.openrgb?.port ?? 6742;
  const client = new Client('RGB Keyboard Skill', port, '127.0.0.1');
  // The SDK has a connection timeout, but individual requests can wait for a reply.
  const deadline = setTimeout(() => {
    console.error('OpenRGB request timed out. Check that its local SDK Server is running.');
    process.exit(1);
  }, 6500);
  try {
    await client.connect(2000);
    const devices = await client.getAllControllerData();
    const keyboards = devices.filter(device => device.type === utils.deviceType.keyboard);
    if (action === 'devices') {
      return keyboards.map(({ name, serial, location, activeMode, modes, leds }) => ({
        name, serial, location, mode: modes[activeMode]?.name,
        modes: modes.map(mode => mode.name), leds: leds.length,
      }));
    }

    const keyboard = chooseKeyboard(keyboards, config.openrgb);
    if (action === 'status') {
      return { name: keyboard.name, mode: keyboard.modes[keyboard.activeMode]?.name, leds: keyboard.leds.length };
    }

    const { deviceId, modes, colors } = keyboard;
    const direct = modes.find(mode => mode.name.toLowerCase() === 'direct');
    if (!direct || !colors.length) throw new Error('This keyboard needs a Direct mode with writable LEDs.');
    const hex = action === 'off' ? '000000' : config.openrgb.workColor ?? '00CFFF';
    if (!/^[0-9a-f]{6}$/i.test(hex)) throw new Error('workColor must have six hexadecimal digits.');
    if (keyboard.activeMode !== direct.id) await client.updateMode(deviceId, direct.id);
    const color = utils.hexColor(hex);
    await client.updateLeds(deviceId, Array(colors.length).fill(color));
    const current = await client.getControllerData(deviceId);
    if (current.activeMode !== direct.id || current.colors.length !== colors.length
      || !current.colors.every(value => value.red === color.red && value.green === color.green && value.blue === color.blue)) {
      throw new Error('OpenRGB did not report the requested mode and color.');
    }
    return { name: keyboard.name, mode: direct.name, color: hex };
  } finally {
    clearTimeout(deadline);
    client.disconnect();
  }
}

async function watch(config) {
  if (config.backend !== 'openrgb') throw new Error('For VGN, use the installed VGN watcher.');
  const localBusy = process.platform === 'win32' && config.windowsActivity !== false ? localActivity() : () => false;
  let stopped = false;
  let previous;
  let lastError;
  const stop = () => { stopped = true; };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);

  function setLight(action) {
    return execFileSync(process.execPath, [__filename, action], {
      timeout: 8000, windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    });
  }

  try {
    while (!stopped) {
      try {
        const wanted = activeCount(config) || localBusy() ? 'on' : 'off';
        if (wanted !== previous) {
          process.stdout.write(setLight(wanted));
          previous = wanted;
        }
        lastError = undefined;
        await delay(250);
      } catch (error) {
        const message = error.stderr?.trim() || error.message;
        if (lastError !== message) console.error(message);
        lastError = message;
        await delay(2000);
      }
    }
  } finally {
    // Another consumer may still be handling active sessions when this watcher stops.
    if (previous === 'on' && !activeCount(config) && !localBusy()) process.stdout.write(setLight('off'));
  }
}

async function main() {
  const action = process.argv[2] || 'status';
  const config = settings();
  if (!['status', 'devices', 'on', 'off', 'watch'].includes(action)) {
    throw new Error('Usage: light.cjs status|devices|on|off|watch');
  }
  if (action === 'watch') return watch(config);
  if (action === 'devices') return console.log(JSON.stringify(await openrgb(config, action), null, 2));
  let result;
  if (config.backend === 'vgn') {
    result = vgn(config, action);
    if (action === 'status') result = JSON.parse(result);
  } else if (config.backend === 'openrgb') {
    result = await openrgb(config, action);
  } else if (action !== 'status') {
    throw new Error('Set backend to vgn or openrgb in ' + configPath);
  }
  if (action === 'status') {
    console.log(JSON.stringify({
      backend: config.backend ?? 'unconfigured', configPath,
      markerDirectory: markerDirectory(config), activeSessions: activeCount(config), device: result,
    }, null, 2));
  } else {
    console.log(typeof result === 'string' ? result : JSON.stringify(result));
  }
}

if (require.main === module) main().catch(error => {
  console.error(error.code === 'MODULE_NOT_FOUND'
    ? 'OpenRGB adapter dependency missing. Run npm install --prefix scripts from the skill directory.'
    : error.message);
  process.exitCode = 1;
});
module.exports = { chooseKeyboard };

