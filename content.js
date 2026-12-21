// content.js - はてなブックマークでNGドメイン・NGキーワードを含む記事を非表示にする

/**
 * 設定を取得する。storage.sync（Firefoxアカウントで端末間同期）に保存し、
 * ngDomainsが未設定で旧storage.localに残っている場合は初回に移行する。
 */
async function getSettings() {
  const synced = await browser.storage.sync.get(['ngDomains', 'ngKeywords', 'enabled']);
  if (!Array.isArray(synced.ngDomains)) {
    const local = await browser.storage.local.get('ngDomains');
    synced.ngDomains = Array.isArray(local.ngDomains) ? local.ngDomains : [];
    await browser.storage.sync.set({ ngDomains: synced.ngDomains });
    await browser.storage.local.remove('ngDomains');
  }
  return {
    ngDomains: synced.ngDomains,
    ngKeywords: Array.isArray(synced.ngKeywords) ? synced.ngKeywords : [],
    enabled: synced.enabled !== false,
  };
}

async function filterArticles() {
  try {
    const { ngDomains, ngKeywords, enabled } = await getSettings();
    if (!enabled || (ngDomains.length === 0 && ngKeywords.length === 0)) {
      return;
    }

    const articles = document.querySelectorAll('li.js-keyboard-selectable-item');
    let removedCount = 0;
    articles.forEach((article) => {
      // ドメインは記事要素のHTML全体、キーワードは表示テキストで判定する
      const shouldRemove =
        ngDomains.some((domain) => article.innerHTML.includes(domain)) ||
        ngKeywords.some((keyword) => article.textContent.includes(keyword));
      if (shouldRemove) {
        article.remove();
        removedCount++;
      }
    });
    console.log(`[はてぶみゅーと] ${removedCount}件の記事を非表示にしました`);
  } catch (error) {
    console.error('[はてぶみゅーと] エラー:', error);
  }
}

filterArticles();

browser.runtime.onMessage.addListener((message) => {
  if (message.action === 'refilter') {
    filterArticles();
  }
});

// 他の端末で設定が変更されたら再フィルタリングする
// （削除済みの記事は戻らないため、リストを減らした場合や無効化した場合は
// ページの再読み込みが必要）
browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync' && (changes.ngDomains || changes.ngKeywords || changes.enabled)) {
    filterArticles();
  }
});
