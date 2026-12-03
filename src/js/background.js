// Based on Feedly Background Tab by Aaron Saray (MIT).
const extension = globalThis.browser ?? chrome;
const storage = extension.runtime.getURL('').startsWith('chrome-extension:')
	? extension.storage.sync : extension.storage.local;
const scriptId = 'konpeito';
let syncing = Promise.resolve();

// The Konpeito site is configured by the user, so the content script is registered at runtime
// instead of being listed in the manifest.
function syncContentScript() {
	syncing = syncing.then(async () => {
		const registered = await extension.scripting.getRegisteredContentScripts({ids: [scriptId]});
		if (registered.length > 0) {
			await extension.scripting.unregisterContentScripts({ids: [scriptId]});
		}

		const {siteUrl} = await storage.get('siteUrl');
		if (typeof siteUrl !== 'string' || !URL.canParse(siteUrl)) {
			return;
		}
		const site = new URL(siteUrl);
		const origins = [`${site.protocol}//${site.hostname}/*`];
		if (!await extension.permissions.contains({origins})) {
			return;
		}
		await extension.scripting.registerContentScripts([{id: scriptId, matches: origins, js: ['js/keypress.js']}]);
	}).catch(error => console.error('Could not register the Konpeito script', error));
	return syncing;
}

extension.runtime.onStartup.addListener(syncContentScript);
extension.runtime.onInstalled.addListener(details => {
	syncContentScript();
	if (details.reason === 'install') {
		extension.runtime.openOptionsPage();
	}
});
extension.permissions.onAdded.addListener(syncContentScript);
extension.permissions.onRemoved.addListener(syncContentScript);
storage.onChanged.addListener(changes => {
	if (changes.siteUrl) {
		syncContentScript();
	}
});

extension.runtime.onMessage.addListener((message, sender) => {
	if (message?.type !== 'open-article' || typeof message.url !== 'string' || sender.tab?.windowId == null) {
		return;
	}

	if (!URL.canParse(message.url)) {
		return;
	}
	const url = new URL(message.url);
	if (url.protocol !== 'https:' && url.protocol !== 'http:') {
		return;
	}

	extension.tabs.create({url: url.href, windowId: sender.tab.windowId, active: false})
		.catch(error => console.error('Could not open the article', error));
});
