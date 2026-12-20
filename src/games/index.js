// Every game in the app, in the order the hub shows them.

import popWords from './pop-words/index.js';
import gridRecall from './grid-recall/index.js';
import pinkExpress from './pink-express/index.js';
import prettyFamiliar from './pretty-familiar/index.js';
import pourfect from './pourfect/index.js';
import puppydoku from './puppydoku/index.js';
import battleships from './battleships/index.js';
import mosaic from './mosaic/index.js';

export const games = [popWords, gridRecall, battleships, pinkExpress, prettyFamiliar, puppydoku, mosaic, pourfect];

export const gameById = (id) => games.find((g) => g.id === id) || null;
