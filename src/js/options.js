// Based on Feedly Background Tab by Aaron Saray (MIT).
const extension = globalThis.browser ?? chrome;
const storage = extension.runtime.getURL('').startsWith('chrome-extension:')
	? extension.storage.sync : extension.storage.local;
const form = document.querySelector('form');
const shortcut = document.querySelector('#fbt_shortcutkey');
const status = document.querySelector('#fbt_status');

storage.get({shortcutKey: ';'}).then(settings => {
	shortcut.value = settings.shortcutKey;
}).catch(() => {
	status.textContent = 'Could not load the shortcut.';
	status.className = 'showstatus failure';
}).finally(() => {
	form.querySelector('fieldset').disabled = false;
});

form.addEventListener('submit', async event => {
	event.preventDefault();

	try {
		await storage.set({shortcutKey: shortcut.value});
		status.textContent = 'Shortcut saved.';
		status.className = 'showstatus success';
	} catch {
		status.textContent = 'Could not save the shortcut.';
		status.className = 'showstatus failure';
	}
});
