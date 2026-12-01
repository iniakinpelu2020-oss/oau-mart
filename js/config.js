// Public, read-only catalogue configuration.
// Loaded as a plain script before js/app.js so index.html needs no inline
// <script> block (which lets the Content-Security-Policy stay strict).
window.OAU_CMS = {
  provider: 'sanity',
  projectId: 'l1refbnu',
  dataset: 'production',
  apiVersion: '2023-01-01',
};
