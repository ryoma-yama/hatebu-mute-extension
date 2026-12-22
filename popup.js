// popup.js - はてぶみゅーとの設定UI
//
// 設定はstorage.syncに保存し、Firefoxアカウントで端末間同期する。
// ngDomains: ブロックするドメイン、ngKeywords: ブロックするキーワード、
// enabled: ブロック自体のオン/オフ（未設定時は有効）。

const enabledCheckbox = document.getElementById('enabled');
const tabDomains = document.getElementById('tabDomains');
const tabKeywords = document.getElementById('tabKeywords');
const countDomains = document.getElementById('countDomains');
const countKeywords = document.getElementById('countKeywords');
const filterInput = document.getElementById('filter');
const listElement = document.getElementById('list');
const newItemInput = document.getElementById('newItem');
const addBtn = document.getElementById('addBtn');
const statusElement = document.getElementById('status');
const pageDomainsElement = document.getElementById('pageDomains');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');

/** ドメイン入力を正規化する（スキーム・www.・パス・大文字を除去） */
function normalizeDomain(value) {
  if (typeof value !== 'string') return '';
  let domain = value.trim().toLowerCase();
  domain = domain.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  domain = domain.split(/[/?#]/)[0];
  domain = domain.replace(/^www\./, '').replace(/\.$/, '');
  return domain;
}

const KEYS = { domains: 'ngDomains', keywords: 'ngKeywords' };
const PLACEHOLDERS = { domains: 'example.com', keywords: 'キーワード' };

let currentTab = 'domains';
let items = { domains: [], keywords: [] };

function showStatus(message) {
  statusElement.textContent = message;
}

/**
 * 設定を読み込む。syncが未設定で旧storage.localにNGドメインが
 * 残っている場合は初回に移行する。
 */
async function loadSettings() {
  const synced = await browser.storage.sync.get(['ngDomains', 'ngKeywords', 'enabled']);
  if (!Array.isArray(synced.ngDomains)) {
    const local = await browser.storage.local.get('ngDomains');
    synced.ngDomains = Array.isArray(local.ngDomains) ? local.ngDomains : [];
    await browser.storage.sync.set({ ngDomains: synced.ngDomains });
    await browser.storage.local.remove('ngDomains');
  }
  items.domains = synced.ngDomains;
  items.keywords = Array.isArray(synced.ngKeywords) ? synced.ngKeywords : [];
  enabledCheckbox.checked = synced.enabled !== false;
}

async function saveItems(tab) {
  await browser.storage.sync.set({ [KEYS[tab]]: items[tab] });
  await notifyTabs();
}

/** 開いているはてなブックマークのタブに再フィルタリングを指示する */
async function notifyTabs() {
  const tabs = await browser.tabs.query({ url: 'https://b.hatena.ne.jp/*' });
  for (const tab of tabs) {
    try {
      await browser.tabs.sendMessage(tab.id, { action: 'refilter' });
    } catch {
      // タブがまだ読み込まれていない場合などは無視する
    }
  }
}

function render() {
  tabDomains.setAttribute('aria-selected', String(currentTab === 'domains'));
  tabKeywords.setAttribute('aria-selected', String(currentTab === 'keywords'));
  countDomains.textContent = items.domains.length;
  countKeywords.textContent = items.keywords.length;
  newItemInput.placeholder = PLACEHOLDERS[currentTab];

  const filter = filterInput.value.trim().toLowerCase();
  const visible = items[currentTab].filter(
    (item) => !filter || item.toLowerCase().includes(filter),
  );

  listElement.replaceChildren();
  if (visible.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = items[currentTab].length === 0 ? '登録なし' : '該当なし';
    listElement.append(li);
    return;
  }
  for (const item of visible) {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = item;
    span.title = item;
    const removeBtn = document.createElement('button');
    removeBtn.textContent = '削除';
    removeBtn.addEventListener('click', async () => {
      items[currentTab] = items[currentTab].filter((value) => value !== item);
      await saveItems(currentTab);
      render();
      showStatus(`削除しました: ${item}`);
    });
    li.append(span, removeBtn);
    listElement.append(li);
  }
}

async function addItem() {
  const raw = newItemInput.value.trim();
  const value = currentTab === 'domains' ? normalizeDomain(raw) : raw;
  if (!value) {
    return;
  }
  if (items[currentTab].includes(value)) {
    showStatus(`登録済みです: ${value}`);
    return;
  }
  items[currentTab] = [...items[currentTab], value].sort();
  await saveItems(currentTab);
  newItemInput.value = '';
  render();
  showStatus(`追加しました: ${value}`);
}

enabledCheckbox.addEventListener('change', async () => {
  await browser.storage.sync.set({ enabled: enabledCheckbox.checked });
  await notifyTabs();
  showStatus(enabledCheckbox.checked ? '有効にしました' : '無効にしました');
});
tabDomains.addEventListener('click', () => {
  currentTab = 'domains';
  render();
});
tabKeywords.addEventListener('click', () => {
  currentTab = 'keywords';
  render();
});
filterInput.addEventListener('input', render);
addBtn.addEventListener('click', addItem);
newItemInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    addItem();
  }
});

loadSettings()
  .then(() => {
    render();
    renderPageDomains();
  })
  .catch((error) => {
    console.error('設定の読み込みエラー:', error);
    showStatus('読み込みに失敗しました');
  });

/** 表示中のはてなブックマークページの記事ドメイン一覧を表示する */
async function renderPageDomains() {
  pageDomainsElement.replaceChildren();
  let domains = [];
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && tab.url.startsWith('https://b.hatena.ne.jp/')) {
      domains = await browser.tabs.sendMessage(tab.id, { action: 'getDomains' });
    }
  } catch {
    domains = [];
  }
  if (!Array.isArray(domains) || domains.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'はてなブックマークのページで開いてください';
    pageDomainsElement.append(li);
    return;
  }
  for (const domain of domains) {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = domain;
    span.title = domain;
    const addDomainBtn = document.createElement('button');
    const registered = items.domains.includes(domain);
    addDomainBtn.textContent = registered ? '登録済み' : '追加';
    addDomainBtn.disabled = registered;
    addDomainBtn.addEventListener('click', async () => {
      items.domains = [...items.domains, domain].sort();
      await saveItems('domains');
      render();
      renderPageDomains();
      showStatus(`追加しました: ${domain}`);
    });
    li.append(span, addDomainBtn);
    pageDomainsElement.append(li);
  }
}

exportBtn.addEventListener('click', () => {
  const data = JSON.stringify(
    { ngDomains: items.domains, ngKeywords: items.keywords },
    null,
    2,
  );
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hatebu-mute-settings.json';
  a.click();
  URL.revokeObjectURL(url);
  showStatus('エクスポートしました');
});

importBtn.addEventListener('click', () => importFile.click());

importFile.addEventListener('change', async () => {
  const file = importFile.files[0];
  importFile.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const domains = Array.isArray(data.ngDomains)
      ? data.ngDomains.map(normalizeDomain).filter(Boolean)
      : [];
    const keywords = Array.isArray(data.ngKeywords)
      ? data.ngKeywords.filter((value) => typeof value === 'string' && value)
      : [];
    items.domains = [...new Set([...items.domains, ...domains])].sort();
    items.keywords = [...new Set([...items.keywords, ...keywords])].sort();
    await browser.storage.sync.set({
      ngDomains: items.domains,
      ngKeywords: items.keywords,
    });
    await notifyTabs();
    render();
    renderPageDomains();
    showStatus(
      `インポートしました（ドメイン${domains.length}件、キーワード${keywords.length}件）`,
    );
  } catch {
    showStatus('インポートに失敗しました');
  }
});
