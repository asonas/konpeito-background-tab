const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const test = require('node:test');

const contentScript = readFileSync('src/js/keypress.js', 'utf8');
const backgroundScript = readFileSync('src/js/background.js', 'utf8');

function listener(register) {
	return {addListener: register};
}

function createApi({scheme, area, settings = {}, grantedOrigins = []}) {
	const handlers = {};
	const registeredScripts = new Map();
	const openedTabs = [];
	const api = {
		handlers,
		registeredScripts,
		openedTabs,
		runtime: {
			getURL: () => `${scheme}://test/`,
			onStartup: listener(handler => { handlers.startup = handler; }),
			onInstalled: listener(handler => { handlers.installed = handler; }),
			onMessage: listener(handler => { handlers.message = handler; }),
			openOptionsPage: async () => { handlers.optionsOpened = true; },
			sendMessage: async message => handlers.message(message, {tab: {windowId: 7}})
		},
		permissions: {
			contains: async ({origins}) => origins.every(origin => grantedOrigins.includes(origin)),
			onAdded: listener(() => {}),
			onRemoved: listener(() => {})
		},
		scripting: {
			getRegisteredContentScripts: async ({ids}) => ids.filter(id => registeredScripts.has(id)).map(id => registeredScripts.get(id)),
			registerContentScripts: async scripts => {
				for (const script of scripts) {
					assert.equal(registeredScripts.has(script.id), false);
					registeredScripts.set(script.id, script);
				}
			},
			unregisterContentScripts: async ({ids}) => ids.forEach(id => registeredScripts.delete(id))
		},
		storage: {
			[area]: {
				get: async keys => {
					if (typeof keys === 'string') {
						return keys in settings ? {[keys]: settings[keys]} : {};
					}
					return {...keys, ...settings};
				},
				onChanged: listener(handler => {
					(handlers.storageChanged ??= []).push(handler);
				})
			}
		},
		tabs: {create: async tab => openedTabs.push({...tab})}
	};
	return api;
}

for (const [namespace, scheme, area] of [
	['chrome', 'chrome-extension', 'sync'],
	['browser', 'moz-extension', 'local']
]) {
	test(`${namespace} opens Konpeito links in the originating window and updates the shortcut`, async () => {
		const api = createApi({scheme, area});
		let handleKey;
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
				addEventListener: (type, handler) => {
					assert.equal(type, 'keydown');
					handleKey = handler;
				}
			}
		});
		await Promise.resolve();

		handleKey({key: ';', repeat: true});
		handleKey({key: ';', isComposing: true});
		handleKey({key: ';', target: {isContentEditable: true}});
		handleKey({key: ';', metaKey: true});
		assert.equal(api.openedTabs.length, 0);

		handleKey({key: ';'});
		for (const handleChange of api.handlers.storageChanged) {
			handleChange({shortcutKey: {newValue: 'x'}});
		}
		handleKey({key: ';'});
		handleKey({key: 'x'});
		api.handlers.message({type: 'open-article', url: 'file:///tmp/article'}, {tab: {windowId: 7}});
		api.handlers.message({type: 'open-article', url: 'invalid'}, {tab: {windowId: 7}});

		assert.deepEqual(api.openedTabs, [
			{url: 'https://example.com/article', windowId: 7, active: false},
			{url: 'https://example.com/article', windowId: 7, active: false}
		]);
	});

	test(`${namespace} runs the content script only on the configured site the user allowed`, async () => {
		const origin = 'https://konpeito.example.com/*';
		const api = createApi({scheme, area, settings: {siteUrl: 'https://konpeito.example.com'}, grantedOrigins: [origin]});
		runInNewContext(backgroundScript, {[namespace]: api, URL, console});

		await api.handlers.startup();
		await api.handlers.startup();
		assert.deepEqual([...api.registeredScripts.values()].map(script => ({...script, matches: [...script.matches], js: [...script.js]})), [
			{id: 'konpeito', matches: [origin], js: ['js/keypress.js']}
		]);

		const denied = createApi({scheme, area, settings: {siteUrl: 'https://konpeito.example.com'}});
		runInNewContext(backgroundScript, {[namespace]: denied, URL, console});
		await denied.handlers.startup();
		assert.equal(denied.registeredScripts.size, 0);

		const unset = createApi({scheme, area, grantedOrigins: [origin]});
		runInNewContext(backgroundScript, {[namespace]: unset, URL, console});
		await unset.handlers.startup();
		assert.equal(unset.registeredScripts.size, 0);
	});
}

test('opens the options page on first install so the user can enter the Konpeito URL', async () => {
	const api = createApi({scheme: 'moz-extension', area: 'local'});
	runInNewContext(backgroundScript, {browser: api, URL, console});

	api.handlers.installed({reason: 'update'});
	assert.equal(api.handlers.optionsOpened, undefined);
	api.handlers.installed({reason: 'install'});
	assert.equal(api.handlers.optionsOpened, true);
});
