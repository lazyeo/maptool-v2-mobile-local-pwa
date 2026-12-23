(function (root, factory) {
  const api = factory(root || globalThis);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ZonePlannerNative = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  function utf8ToBase64(text) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(text, 'utf8').toString('base64');
    }
    return btoa(unescape(encodeURIComponent(text)));
  }

  function base64ToUtf8(text) {
    const normalized = String(text || '').replace(/^data:[^,]+,/, '');
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(normalized, 'base64').toString('utf8');
    }
    return decodeURIComponent(escape(atob(normalized)));
  }

  function getExportFilename(date = new Date()) {
    return `zone-planner-${date.toISOString().slice(0, 10)}.json`;
  }

  function getCapacitor() {
    return root.Capacitor || null;
  }

  function getPlugins() {
    return getCapacitor()?.Plugins || {};
  }

  function isNativeApp() {
    const cap = getCapacitor();
    if (!cap) return false;
    if (typeof cap.isNativePlatform === 'function') {
      return cap.isNativePlatform();
    }
    if (typeof cap.getPlatform === 'function') {
      return cap.getPlatform() !== 'web';
    }
    return false;
  }

  async function pickImageForOCR(options = {}) {
    if (!isNativeApp()) return null;
    const { Camera } = getPlugins();
    if (!Camera) return null;

    const sourceName = options.source === 'photos' ? 'Photos' : 'Camera';
    const cameraSource = Camera.CameraSource?.[sourceName] || sourceName.toUpperCase();
    const resultType = Camera.CameraResultType?.Uri || 'uri';

    const photo = await Camera.getPhoto({
      source: cameraSource,
      resultType,
      quality: 90,
      preserveAspectRatio: true,
      correctOrientation: true
    });

    return photo.webPath || photo.path || photo.dataUrl || null;
  }

  async function pickImportJson() {
    if (!isNativeApp()) return null;
    const { FilePicker } = getPlugins();
    if (!FilePicker) return null;

    const picked = await FilePicker.pickFiles({
      limit: 1,
      readData: true,
      types: ['application/json', 'public.json', 'json']
    });

    const file = picked?.files?.[0];
    if (!file) return null;

    let text = '';
    if (typeof file.data === 'string' && file.data.length > 0) {
      text = base64ToUtf8(file.data);
    } else if (typeof file.path === 'string' && file.path.length > 0) {
      const { Filesystem } = getPlugins();
      if (!Filesystem) {
        throw new Error('Filesystem plugin unavailable for import fallback');
      }
      const result = await Filesystem.readFile({ path: file.path });
      text = typeof result.data === 'string' ? base64ToUtf8(result.data) : '';
    }

    if (!text) {
      throw new Error('No readable JSON content returned from native picker');
    }

    return {
      name: file.name || 'zones.json',
      text
    };
  }

  async function exportJsonFile({ filename, content, mimeType = 'application/json' }) {
    if (!isNativeApp()) return null;
    const { Filesystem, Share } = getPlugins();
    if (!Filesystem || !Share) {
      throw new Error('Filesystem or Share plugin unavailable');
    }

    const path = `exports/${filename}`;
    await Filesystem.writeFile({
      path,
      data: utf8ToBase64(content),
      directory: Filesystem.Directory?.Cache,
      recursive: true
    });

    const fileUri = await Filesystem.getUri({
      path,
      directory: Filesystem.Directory?.Cache
    });

    await Share.share({
      title: filename,
      text: 'Exported Zone Planner zones JSON',
      url: fileUri.uri,
      dialogTitle: 'Export zones'
    });

    return {
      shared: true,
      path,
      uri: fileUri.uri,
      mimeType
    };
  }

  function registerBackHandler(handler) {
    if (!isNativeApp()) return null;
    const { App } = getPlugins();
    if (!App?.addListener) return null;
    return App.addListener('backButton', handler);
  }

  async function exitApp() {
    if (!isNativeApp()) return false;
    const { App } = getPlugins();
    if (!App?.exitApp) return false;
    await App.exitApp();
    return true;
  }

  async function setStatusBarStyle() {
    if (!isNativeApp()) return false;
    const { StatusBar } = getPlugins();
    if (!StatusBar?.setStyle) return false;

    const style = StatusBar.Style?.Dark || 'DARK';
    await StatusBar.setStyle({ style });
    if (StatusBar.setBackgroundColor) {
      await StatusBar.setBackgroundColor({ color: '#f3efe8' });
    }
    return true;
  }

  async function triggerHaptic(style = 'light') {
    if (!isNativeApp()) return false;
    const { Haptics } = getPlugins();
    if (!Haptics?.impact) return false;

    const impactStyle = Haptics.ImpactStyle?.[style.charAt(0).toUpperCase() + style.slice(1)] || style.toUpperCase();
    await Haptics.impact({ style: impactStyle });
    return true;
  }

  return {
    utf8ToBase64,
    base64ToUtf8,
    getExportFilename,
    isNativeApp,
    pickImageForOCR,
    pickImportJson,
    exportJsonFile,
    registerBackHandler,
    exitApp,
    setStatusBarStyle,
    triggerHaptic
  };
});
