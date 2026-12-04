import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import test from 'node:test';
import {chromiumBinary, until, withChromiumPage} from '../tools/chromium_pipe.mjs';

test('bundled search keeps edited query through reload and Back/Forward in both locales', {timeout: 60_000}, async () => {
  const server = spawn(process.env.PYTHON || 'python3', ['-B', 'tools/open_docs.py', '--no-open']);
  const lines = createInterface({input: server.stdout});
  try {
    const [url] = await once(lines, 'line');
    const origin = new URL(url).origin;
    await withChromiumPage(chromiumBinary(), async ({command, evaluate}) => {
      const wait = (expression, label) => until(() => evaluate(expression), Date.now() + 5000, label);
      const selector = 'main input[type=search]';
      const input = `document.querySelector(${JSON.stringify(selector)})`;
      const state = async (query) => {
        const expected = JSON.stringify(query);
        await wait(`${input}?.value === ${expected} && new URLSearchParams(location.search).get('q') === ${expected}`,
          `Search field and URL did not agree on ${query}`);
      };
      for (const prefix of ['', '/ja']) {
        const path = prefix + '/search/';
        await command('Page.navigate', {url: origin + path + '?q=Figma&other=keep#anchor'});
        await state('Figma');
        const historyLength = await evaluate('history.length');
        await evaluate(`${input}.focus(); ${input}.select();`);
        await command('Input.insertText', {text: 'Flow'});
        await state('Flow');
        await command('Input.insertText', {text: ' workspace'});
        await state('Flow workspace');
        assert.equal(await evaluate('history.length'), historyLength, 'typing replaces the current search entry');
        assert.equal(await evaluate("new URLSearchParams(location.search).get('other')"), 'keep');
        assert.equal(await evaluate('location.hash'), '#anchor');

        await command('Page.reload');
        await state('Flow workspace');
        await wait("document.querySelector('main li a')?.getAttribute('href')", 'Search did not render article results');
        await evaluate("document.querySelector('main li a').click()");
        const article = await wait(`location.pathname !== ${JSON.stringify(path)} && location.pathname`, 'Article did not open');
        await evaluate('history.back()');
        await state('Flow workspace');
        await evaluate('history.forward()');
        await wait(`location.pathname === ${JSON.stringify(article)}`, 'Forward did not reopen the article');
        await evaluate('history.back()');
        await state('Flow workspace');

        await evaluate(`${input}.focus(); ${input}.select();`);
        await command('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Backspace'});
        await command('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Backspace'});
        await wait(`${input}?.value === '' && !new URLSearchParams(location.search).has('q')`, 'Clearing search left a query in the URL');
      }
    });
  } finally {
    lines.close();
    server.kill();
  }
});
