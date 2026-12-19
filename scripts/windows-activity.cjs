const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { StringDecoder } = require('node:string_decoder');

const pollMs = 1000;
const readBytes = 256 * 1024;

function directories(directory) {
  try {
    return fs.readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(error.code)) return [];
    throw error;
  }
}

function localActivity(home = os.homedir(), appData = process.env.LOCALAPPDATA) {
  const readers = new Map();
  let nextPoll = 0;
  let busy = false;

  function scan(file, kind, now) {
    const ttl = kind === 'workbuddy' ? 60000 : 25000;
    let reader = readers.get(file);
    if (reader) reader.seen = now;
    let stat;
    try {
      stat = fs.statSync(file);
    } catch (error) {
      if (['ENOENT', 'EACCES', 'EPERM'].includes(error.code)) return;
      throw error;
    }
    if (!reader || reader.offset > stat.size || stat.ino !== reader.inode) {
      const start = Math.max(0, stat.size - readBytes);
      reader = {
        kind, seen: now, offset: start, inode: stat.ino, busyAt: 0, incomplete: '',
        dropFirst: start > 0, decoder: new StringDecoder('utf8'),
      };
      readers.set(file, reader);
    }
    if (stat.size > reader.offset) {
      const bytes = Buffer.allocUnsafe(Math.min(readBytes, stat.size - reader.offset));
      let read = 0;
      let fd;
      try {
        fd = fs.openSync(file, 'r');
        read = fs.readSync(fd, bytes, 0, bytes.length, reader.offset);
      } catch (error) {
        if (!['ENOENT', 'EACCES', 'EPERM'].includes(error.code)) throw error;
      } finally {
        if (fd !== undefined) fs.closeSync(fd);
      }
      reader.offset += read;
      const lines = (reader.incomplete + reader.decoder.write(bytes.subarray(0, read))).split(/\r?\n/);
      reader.incomplete = lines.pop() || '';
      if (reader.dropFirst && lines.length) {
        lines.shift();
        reader.dropFirst = false;
      }
      if (reader.incomplete.length > 2 * readBytes) {
        reader.incomplete = '';
        reader.dropFirst = true;
      }
      for (const line of lines) {
        if (kind === 'workbuddy') {
          if ((line.includes('runtime-status:persisted') && /"state"\s*:\s*"working"/.test(line))
            || (line.includes('busy-ownership:reconcile') && /"from"\s*:\s*"working"/.test(line))) {
            reader.busyAt = stat.mtimeMs;
          } else if (line.includes('runtime-status:persisted') && /"state"\s*:\s*"idle"/.test(line)) {
            reader.busyAt = 0;
          }
        } else {
          let event;
          try { event = JSON.parse(line); } catch { continue; }
          if (!event) continue;
          if (event.role === 'user' || event.role === 'tool' || (event.role === 'assistant' && event.tool_calls?.length)) {
            reader.busyAt = stat.mtimeMs;
          } else if (event.role === 'assistant') {
            reader.busyAt = 0;
          }
        }
      }
    }
    if (reader.busyAt && now - (kind === 'workbuddy' ? stat.mtimeMs : reader.busyAt) < ttl) busy = true;
  }

  function scanDoubao(directory, depth, now) {
    for (const entry of directories(directory)) {
      const location = path.join(directory, entry.name);
      if (depth && entry.isDirectory()) scanDoubao(location, depth - 1, now);
      else if (entry.isFile() && entry.name === 'trajectory.jsonl') scan(location, 'doubao', now);
    }
  }

  return function isBusy(now = Date.now()) {
    if (now < nextPoll) return busy;
    nextPoll = now + pollMs;
    busy = false;
    const d = new Date(now);
    const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(value => String(value).padStart(2, '0')).join('-');
    const conversations = path.join(home, '.workbuddy', 'logs', date, 'sdk', 'conversations');
    for (const entry of directories(conversations)) {
      if (entry.isFile() && entry.name.endsWith('.log') && entry.name !== 'operation.log' && !entry.name.includes('warning')) {
        scan(path.join(conversations, entry.name), 'workbuddy', now);
      }
    }
    if (appData) {
      const userData = path.join(appData, 'Doubao', 'User Data');
      for (const profile of directories(userData)) {
        if (profile.isDirectory() && /^Profile/.test(profile.name)) {
          scanDoubao(path.join(userData, profile.name, '.doubao', 'agent_mode', 'workspace', '.sessions'), 6, now);
        }
      }
    }
    for (const [file, reader] of readers) {
      if (reader.seen !== now) readers.delete(file);
    }
    return busy;
  };
}

module.exports = { localActivity };

