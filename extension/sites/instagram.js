// Instagram site adapter for Gatekeeper.
// Appeals are disabled for Instagram: strict daily limit only.

(() => {
  window.__gatekeeperSite = {
    id: 'instagram',
    label: 'Instagram',
    allowAppeal: false,
    placeholder: '',
    extractPage: () => '',
  };
})();
