// content.js - はてなブックマークでNGドメイン・NGキーワードを含む記事を非表示にする
//
// 記事要素は削除せずdisplay:noneで隠す。無効化やリスト削除も
// 再読み込みなしで即時反映される。

const HIDDEN_ATTRIBUTE = 'data-hatebu-mute-hidden';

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
    ngDomains: synced.ngDomains.map(normalizeDomain).filter(Boolean),
    ngKeywords: Array.isArray(synced.ngKeywords) ? synced.ngKeywords : [],
    enabled: synced.enabled !== false,
  };
}

/** ドメイン入力を正規化する（スキーム・www.・パス・大文字を除去） */
function normalizeDomain(value) {
  if (typeof value !== 'string') return '';
  let domain = value.trim().toLowerCase();
  domain = domain.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  domain = domain.split(/[/?#]/)[0];
  domain = domain.replace(/^www\./, '').replace(/\.$/, '');
  return domain;
}

/** 記事のリンク先ホスト名を取得する */
function articleHostname(article) {
  const link = article.querySelector('a.js-keyboard-openable[href]');
  if (link) {
    try {
      return normalizeDomain(new URL(link.href).hostname);
    } catch {
      // URLとして解釈できない場合はドメイン表示にフォールバックする
    }
  }
  const domainLabel = article.querySelector('.entrylist-contents-domain span');
  return domainLabel ? normalizeDomain(domainLabel.textContent) : '';
}

/** ホスト名がNGドメイン（完全一致またはサブドメイン）に当たるか */
function matchesDomain(hostname, ngDomains) {
  return ngDomains.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
  );
}

async function filterArticles() {
  try {
    const { ngDomains, ngKeywords, enabled } = await getSettings();
    const articles = document.querySelectorAll('li.js-keyboard-selectable-item');
    let hiddenCount = 0;
    articles.forEach((article) => {
      const shouldHide =
        enabled &&
        (matchesDomain(articleHostname(article), ngDomains) ||
          ngKeywords.some((keyword) => article.textContent.includes(keyword)));
      if (shouldHide) {
        article.style.display = 'none';
        article.setAttribute(HIDDEN_ATTRIBUTE, '');
        hiddenCount++;
      } else if (article.hasAttribute(HIDDEN_ATTRIBUTE)) {
        article.style.display = '';
        article.removeAttribute(HIDDEN_ATTRIBUTE);
      }
    });
    browser.runtime
      .sendMessage({ action: 'hiddenCount', count: hiddenCount })
      .catch(() => {});
  } catch (error) {
    console.error('[はてぶみゅーと] エラー:', error);
  }
}

filterArticles();

// 後から追加された記事にも適用する
let scheduled = false;
const observer = new MutationObserver(() => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    filterArticles();
  });
});
observer.observe(document.body, { childList: true, subtree: true });

browser.runtime.onMessage.addListener((message) => {
  if (message.action === 'refilter') {
    filterArticles();
  }
  if (message.action === 'getDomains') {
    const domains = new Set();
    document
      .querySelectorAll('li.js-keyboard-selectable-item')
      .forEach((article) => {
        const hostname = articleHostname(article);
        if (hostname) domains.add(hostname);
      });
    return Promise.resolve([...domains].sort());
  }
  return undefined;
});

// 他の端末で設定が変更されたら再フィルタリングする
browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync' && (changes.ngDomains || changes.ngKeywords || changes.enabled)) {
    filterArticles();
  }
});
