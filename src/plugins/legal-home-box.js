/**
 * Gives the homepage box (src/components/LegalHomeBox) what it needs: when people last had to agree to our Terms of
 * Service and Privacy Policy, from site/docs/legal/{terms,privacy}.yaml. A yaml file that does not fit fails the build.
 */
const fs = require('fs')
const path = require('path')
const { DIR, agreeModified } = require('../../scripts/legal-version.js')

const PAGES = { terms: '/docs/legal/terms-of-service', privacy: '/docs/legal/privacy-policy' }

module.exports = function legalHomeBox({ siteDir }) {
  const file = (name) => path.join(siteDir, DIR, `${name}.yaml`)
  return {
    name: 'legal-home-box',
    getPathsToWatch: () => Object.keys(PAGES).map(file),
    async contentLoaded({ actions }) {
      actions.setGlobalData(
        Object.fromEntries(
          Object.entries(PAGES).map(([name, url]) => [
            name,
            { changed: agreeModified(fs.readFileSync(file(name), 'utf8'), `${DIR}/${name}.yaml`), url },
          ]),
        ),
      )
    },
  }
}
