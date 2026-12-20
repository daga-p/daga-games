import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/shell.css';
import './styles/hub.css';

import { initStore } from './kit/store.js';
import { primeAudio } from './kit/sound.js';
import { setHubOpener, openLobby, startGame } from './kit/shell.js';
import { openHub } from './hub/hub.js';
import { gameById } from './games/index.js';
import { initNative } from './kit/native.js';

async function boot() {
  await initStore();
  primeAudio();
  setHubOpener(openHub);
  initNative();

  // #grid-recall opens that game's lobby, #grid-recall/play starts it.
  // Handy for testing and for deep links later.
  const [id, action] = location.hash.replace(/^#\/?/, '').split('/');
  const game = id && gameById(id);
  if (game && action === 'play') startGame(game, {});
  else if (game) openLobby(game);
  else openHub();
}

boot();
