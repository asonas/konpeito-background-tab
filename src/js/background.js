// Based on Feedly Background Tab by Aaron Saray (MIT).
const extension = globalThis.browser ?? chrome;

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
