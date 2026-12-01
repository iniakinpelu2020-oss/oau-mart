import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: 'l1refbnu',
    dataset: 'production',
  },
  // Where `npm run deploy` publishes the Studio:
  // https://oau-mart.sanity.studio
  studioHost: 'oau-mart',
  deployment: {
    appId: 'fo691fcx7tdgrkojminsz7kl',
  },
});
