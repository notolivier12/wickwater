/* iPhone features: haptics and saved progress. On the web these fall back quietly. */
const Native = (() => {
  const cap = window.capacitorExports?.Capacitor, on = !!cap?.isNativePlatform?.();
  const plug = n => on ? window.capacitorExports.registerPlugin(n) : null;
  const H = plug('Haptics'), P = plug('Preferences');
  const quiet = p => p?.catch?.(() => {});
  return {
    on,
    tap: () => quiet(H?.impact({ style: 'LIGHT' })),
    thud: () => quiet(H?.impact({ style: 'HEAVY' })),
    good: () => quiet(H?.notification({ type: 'SUCCESS' })),
    async load() {
      try {
        const s = P ? (await P.get({ key: 'save' })).value : localStorage.getItem('wickwater');
        return JSON.parse(s) || {};
      } catch { return {}; }
    },
    save(d) {
      const s = JSON.stringify(d);
      if (P) quiet(P.set({ key: 'save', value: s }));
      else try { localStorage.setItem('wickwater', s); } catch {}
    },
  };
})();
