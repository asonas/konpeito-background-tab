const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const test = require('node:test');

const contentScript = readFileSync('src/js/keypress.js', 'utf8');
const backgroundScript = readFileSync('src/js/background.js', 'utf8');

for (const [namespace, scheme, area] of [
	['chrome', 'chrome-extension', 'sync'],
	['browser', 'moz-extension', 'local']
]) {
	test(`${namespace} opens Konpeito links in the originating window and updates the shortcut`, async () => {
		const tabs = [];
		let handleMessage;
		let handleKey;
		let handleChange;
		const api = {
			runtime: {
				getURL: () => `${scheme}://test/`,
				onMessage: {addListener: listener => { handleMessage = listener; }},
				sendMessage: async message => handleMessage(message, {tab: {windowId: 7}})
			},
			storage: {
				[area]: {
					get: async defaults => defaults,
					onChanged: {addListener: listener => { handleChange = listener; }}
				}
			},
			tabs: {create: async tab => tabs.push({...tab})}
		};
		runInNewContext(backgroundScript, {[namespace]: api, URL, console});
		runInNewContext(contentScript, {
			[namespace]: api,
			console,
			document: {
				querySelector: selector => {
					assert.equal(selector, 'article[tabindex="-1"] h1 a[target="_blank"]');
					return {dataset: {}, href: 'https://example.com/article'};
				}
			},
			window: {
				addEventListener: (type, listener) => {
					assert.equal(type, 'keydown');
					handleKey = listener;
				}
			}
		});
		await Promise.resolve();

		handleKey({key: ';', repeat: true});
		handleKey({key: ';', isComposing: true});
		handleKey({key: ';', target: {isContentEditable: true}});
		handleKey({key: ';', metaKey: true});
		assert.equal(tabs.length, 0);

		handleKey({key: ';'});
		handleChange({shortcutKey: {newValue: 'x'}});
		handleKey({key: ';'});
		handleKey({key: 'x'});
		handleMessage({type: 'open-article', url: 'file:///tmp/article'}, {tab: {windowId: 7}});
		handleMessage({type: 'open-article', url: 'invalid'}, {tab: {windowId: 7}});

		assert.deepEqual(tabs, [
			{url: 'https://example.com/article', windowId: 7, active: false},
			{url: 'https://example.com/article', windowId: 7, active: false}
		]);
	});
}
