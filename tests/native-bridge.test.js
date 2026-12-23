const test = require('node:test');
const assert = require('node:assert/strict');

function withBridge(overrides, run) {
  const bridgePath = require.resolve('../native-bridge.js');
  const previousCapacitor = globalThis.Capacitor;
  delete require.cache[bridgePath];
  globalThis.Capacitor = overrides?.Capacitor;
  const bridge = require('../native-bridge.js');

  const finish = async () => {
    globalThis.Capacitor = previousCapacitor;
    delete require.cache[bridgePath];
  };

  return Promise.resolve()
    .then(() => run(bridge))
    .finally(finish);
}

test('getExportFilename uses ISO date prefix', () => withBridge({}, (bridge) => {
  assert.equal(
    bridge.getExportFilename(new Date('2026-05-02T10:11:12Z')),
    'zone-planner-2026-05-02.json'
  );
}));

test('isNativeApp is false when Capacitor is missing', () => withBridge({}, (bridge) => {
  assert.equal(bridge.isNativeApp(), false);
}));

test('isNativeApp is true when Capacitor reports native platform', () => withBridge({
  Capacitor: {
    isNativePlatform() {
      return true;
    },
    Plugins: {}
  }
}, (bridge) => {
  assert.equal(bridge.isNativeApp(), true);
}));

test('base64 helpers round-trip utf8 text', () => withBridge({}, (bridge) => {
  const text = 'Zone Planner – Rolleston';
  const encoded = bridge.utf8ToBase64(text);
  assert.equal(bridge.base64ToUtf8(encoded), text);
}));

test('pickImportJson decodes base64 payload from native file picker', async () => withBridge({
  Capacitor: {
    isNativePlatform() {
      return true;
    },
    Plugins: {
      FilePicker: {
        async pickFiles() {
          return {
            files: [
              {
                name: 'zones.json',
                data: Buffer.from('{"zones":[]}', 'utf8').toString('base64')
              }
            ]
          };
        }
      }
    }
  }
}, async (bridge) => {
  const result = await bridge.pickImportJson();
  assert.deepEqual(result, { name: 'zones.json', text: '{"zones":[]}' });
}));
