import { initBotId } from 'botid/client/core'

// Server Actions POST to the page they are called from. Protect the pages
// where Guns are written and praised (checked server-side with checkBotId()).
initBotId({
  protect: [
    { path: '/feed', method: 'POST' },
    { path: '/gun/*', method: 'POST' },
    { path: '/u/*', method: 'POST' },
  ],
})
