// background.js - 非表示件数をツールバーアイコンのバッジに表示する

browser.runtime.onMessage.addListener((message, sender) => {
  if (message.action === 'hiddenCount' && sender.tab) {
    browser.action.setBadgeText({
      tabId: sender.tab.id,
      text: message.count > 0 ? String(message.count) : '',
    });
  }
});
