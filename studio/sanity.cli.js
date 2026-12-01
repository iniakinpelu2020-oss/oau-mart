import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: 'l1refbnu',
    dataset: 'production',
  },
  // Where `npm run deploy` publishes the Studio:
  // https://oau-mart.sanity.studio
  deployment: {
    appId: 'l1refbnu',
    studioHost: 'oau-mart',
  },
});
