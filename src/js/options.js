// Based on Feedly Background Tab by Aaron Saray (MIT).
const extension = globalThis.browser ?? chrome;
const storage = extension.runtime.getURL('').startsWith('chrome-extension:')
	? extension.storage.sync : extension.storage.local;
const form = document.querySelector('form');
const site = document.querySelector('#fbt_siteurl');
const shortcut = document.querySelector('#fbt_shortcutkey');
const status = document.querySelector('#fbt_status');
let savedSiteUrl = '';

function originPattern(siteUrl) {
	const url = new URL(siteUrl);
	return `${url.protocol}//${url.hostname}/*`;
}

function showStatus(message, type) {
	status.textContent = message;
	status.className = `showstatus ${type}`;
}

storage.get({siteUrl: '', shortcutKey: ';'}).then(settings => {
	savedSiteUrl = settings.siteUrl;
	site.value = settings.siteUrl;
	shortcut.value = settings.shortcutKey;
}).catch(() => {
	showStatus('Could not load the settings.', 'failure');
}).finally(() => {
	form.querySelector('fieldset').disabled = false;
});

form.addEventListener('submit', event => {
	event.preventDefault();

	const url = URL.canParse(site.value) ? new URL(site.value) : null;
	if (url?.protocol !== 'https:' && url?.protocol !== 'http:') {
		showStatus('Enter the Konpeito URL starting with https:// or http://.', 'failure');
		return;
	}
	const siteUrl = url.origin;
	const origins = [originPattern(siteUrl)];

	// Firefox only shows the permission prompt while handling the user's click, so request it before any await.
	extension.permissions.request({origins}).then(async granted => {
		if (!granted) {
			showStatus(`Allow access to ${url.hostname} to use the shortcut there.`, 'failure');
			return;
		}

		await storage.set({siteUrl, shortcutKey: shortcut.value});
		if (savedSiteUrl && originPattern(savedSiteUrl) !== origins[0]) {
			await extension.permissions.remove({origins: [originPattern(savedSiteUrl)]});
		}
		savedSiteUrl = siteUrl;
		site.value = siteUrl;
		showStatus('Settings saved. Reload open Konpeito tabs to use the shortcut.', 'success');
	}).catch(() => {
		showStatus('Could not save the settings.', 'failure');
	});
});
