// Based on Feedly Background Tab by Aaron Saray (MIT).
(() => {
	const extension = globalThis.browser ?? chrome;
	const storage = extension.runtime.getURL('').startsWith('chrome-extension:')
		? extension.storage.sync : extension.storage.local;
	const articleLink = 'article[tabindex="-1"] h1 a[target="_blank"]';
	let shortcutKey = ';';

	storage.onChanged.addListener(changes => {
		if (changes.shortcutKey) {
			shortcutKey = changes.shortcutKey.newValue ?? ';';
		}
	});

	storage.get({shortcutKey: ';'}).then(settings => {
		shortcutKey = settings.shortcutKey;
	}).catch(error => console.error('Could not load the shortcut', error));

	window.addEventListener('keydown', event => {
		const target = event.target;
		if (event.defaultPrevented || event.repeat || event.isComposing ||
			event.altKey || event.ctrlKey || event.metaKey || event.key !== shortcutKey ||
			target?.isContentEditable || target?.closest?.('input, textarea, select, [role="textbox"]')) {
			return;
		}

		const link = document.querySelector(articleLink);
		if (link) {
			extension.runtime.sendMessage({type: 'open-article', url: link.dataset.originalUrl || link.href})
				.catch(error => console.error('Could not request the article tab', error));
		}
	});
})();
