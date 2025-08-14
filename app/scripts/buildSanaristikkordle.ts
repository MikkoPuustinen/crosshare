#!/usr/bin/env -S npx tsx
export {};

import fs from 'fs';
import util from 'util';
import { rawBuild } from '../lib/WordDB.js';

const writeFile = util.promisify(fs.writeFile);
const readFile = util.promisify(fs.readFile);

if (process.argv.length !== 4) {
  throw Error(
    'Invalid use of buildWordlist.\nUsage: `buildWordlist.ts <path to peter brodas list> <path to cluedata> <path to expanded wordlist> <path to spread the wordlist> <output filename>`'
  );
}

const data = process.argv[2];
const out = process.argv[3];

const MAX_LENGTH = 5;

if (!data || !out) {
  throw new Error('bad args');
}

const wordlist: Record<string, 0 | 1 | 2 | 3> = {};



const spreadScoreMap = (spreadScore: number): 0 | 1 | 2 | 3 => {
  if (spreadScore < 30) {
    return 0;
  }
  if (spreadScore < 40) {
    return 1;
  }
  if (spreadScore < 50) {
    return 2;
  }
  return 3;
};

function fileContentsToWords(contents: string): [string, number][] {
  const wordLines = contents.match(/[^\r\n]+/g);
  if (!wordLines) {
    throw new Error('malformed wordlist');
  }
  return wordLines
    .map((s): [string, string] => {
      const split = s.toUpperCase().split(';');
      if (split[0] && split[1]) {
        return [split[0], split[1]];
      }
      if (split[0]) {
        return [split[0], '0'];
      }
      console.log('malformed word: ' + s);
      return ['1', '0'];
    })
    .filter((s) => !/[^ÅÄÖA-Z]/.test(s[0])) /* Filter any words w/ non-letters */
    .map((s): [string, number] => [s[0], parseInt(s[1])]);
}

async function buildWordlist(
    data: string
) {
  await readFile(data, 'utf8').then((sc: string) => {
    const spreadWords = fileContentsToWords(sc);
    spreadWords.forEach(([word, score]) => {
      if (word.length <= MAX_LENGTH) {
        wordlist[word] = spreadScoreMap(score);
      }
    });
  });
}

buildWordlist(data)
  .then(async () => {
    console.log('starting build');
    const db = rawBuild(Object.entries(wordlist));
    console.log('built');

    const outContent = JSON.stringify(db);
    await writeFile(out, outContent).then(() => {
      console.log('wrote result to ' + out);
    });
  })
  .catch((e: unknown) => {
    console.log(e);
  });
