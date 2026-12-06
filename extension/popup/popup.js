// 获取checkbox元素
const showWhenVideoFullscreenCheckbox = document.getElementById('showWhenVideoFullscreen');
const showOnFullscreenCheckbox = document.getElementById('showOnFullscreen');
const showSecondsCheckbox = document.getElementById('showSeconds');
const showProgressCheckbox = document.getElementById('showProgress');
const autoHideCheckbox = document.getElementById('autoHide');
const layoutSnapRadio = document.getElementById('layoutSnap');
const layoutFloatRadio = document.getElementById('layoutFloat');
const langSelector = document.getElementById('langSelector');
const resetFloatButton = document.getElementById('resetFloatButton');
const resetFloatStatus = document.getElementById('resetFloatStatus');
const fontSizeRange = document.getElementById('fontSize');
const fontSizeValue = document.getElementById('fontSizeValue');
const wheelZoomCheckbox = document.getElementById('wheelZoom');
const PRIVACY_POLICY_URL = 'https://mrchipset.github.io/fullscreen-time/privacy-policy.html';

// Keep in sync with FONT_SIZE_* in src/widgets.js and the range bounds below.
const FONT_SIZE_DEFAULT = 15;
const FONT_SIZE_SAVE_DELAY = 300;

let resetStatusTimer = null;
let fontSizeSaveTimer = null;

function clearResetStatusTimer() {
  if (resetStatusTimer) {
    clearTimeout(resetStatusTimer);
    resetStatusTimer = null;
  }
}

function showResetStatus(messageKey) {
  clearResetStatusTimer();
  resetFloatStatus.textContent = i18n.t(messageKey);
  resetStatusTimer = setTimeout(() => {
    resetFloatStatus.textContent = '';
    resetStatusTimer = null;
  }, 3000);
}

function clampFontSize(value) {
  const numeric = Math.round(Number(value));
  if (!Number.isFinite(numeric)) return FONT_SIZE_DEFAULT;
  const min = Number(fontSizeRange.min);
  const max = Number(fontSizeRange.max);
  return Math.min(max, Math.max(min, numeric));
}

// Reflect a font size in the slider and its readout; returns the clamped value.
function renderFontSize(value) {
  const size = clampFontSize(value);
  fontSizeRange.value = String(size);
  fontSizeRange.setAttribute('aria-valuetext', `${size} px`);
  fontSizeValue.textContent = `${size} px`;
  return size;
}

function saveFontSize(value) {
  chrome.storage.sync.set({ fontSize: clampFontSize(value) });
}

// 页面加载时
document.addEventListener('DOMContentLoaded', () => {
  // 初始化自定义 i18n（异步加载翻译）
  i18n.init()
    .then(() => {
      langSelector.value = i18n.getCurrentLang();
      document.documentElement.lang = i18n.getCurrentLang() === 'zh_CN' ? 'zh-CN' : 'en';
    })
    .finally(() => {
      document.documentElement.classList.remove('i18n-pending');
    });

  chrome.storage.sync.get(
    {
      showWhenVideoFullscreen: true,
      showOnFullscreen: true,
      showSeconds: true,
      showProgress: true,
      autoHide: false,
      layoutMode: 'snap',
      fontSize: FONT_SIZE_DEFAULT,
      wheelZoom: false
    },
    (items) => {
      showWhenVideoFullscreenCheckbox.checked = items.showWhenVideoFullscreen;
      showOnFullscreenCheckbox.checked = items.showOnFullscreen;
      showSecondsCheckbox.checked = items.showSeconds;
      showProgressCheckbox.checked = items.showProgress;
      autoHideCheckbox.checked = items.autoHide;
      renderFontSize(items.fontSize);
      wheelZoomCheckbox.checked = items.wheelZoom === true;
      if (items.layoutMode === 'float') {
        layoutFloatRadio.checked = true;
      } else {
        layoutSnapRadio.checked = true;
      }
    }
  );
});

// 语言切换
langSelector.addEventListener('change', (e) => {
  i18n.switchLang(e.target.value).then(() => {
    document.documentElement.lang = e.target.value === 'zh_CN' ? 'zh-CN' : 'en';
  });
  clearResetStatusTimer();
  resetFloatStatus.textContent = '';
});

// 监听checkbox变化
showWhenVideoFullscreenCheckbox.addEventListener('change', (event) => {
  chrome.storage.sync.set({ showWhenVideoFullscreen: event.target.checked });
});

showOnFullscreenCheckbox.addEventListener('change', (event) => {
  chrome.storage.sync.set({ showOnFullscreen: event.target.checked });
});

showSecondsCheckbox.addEventListener('change', (event) => {
  chrome.storage.sync.set({ showSeconds: event.target.checked });
});

showProgressCheckbox.addEventListener('change', (event) => {
  chrome.storage.sync.set({ showProgress: event.target.checked });
});

autoHideCheckbox.addEventListener('change', (event) => {
  chrome.storage.sync.set({ autoHide: event.target.checked });
});

wheelZoomCheckbox.addEventListener('change', (event) => {
  chrome.storage.sync.set({ wheelZoom: event.target.checked });
});

layoutSnapRadio.addEventListener('change', () => {
  if (layoutSnapRadio.checked) {
    chrome.storage.sync.set({ layoutMode: 'snap' });
  }
});

layoutFloatRadio.addEventListener('change', () => {
  if (layoutFloatRadio.checked) {
    chrome.storage.sync.set({ layoutMode: 'float' });
  }
});

// 字号：拖动时即时更新读数，停顿/松手后再写入存储，避免写配额被刷爆
fontSizeRange.addEventListener('input', () => {
  renderFontSize(fontSizeRange.value);
  if (fontSizeSaveTimer) clearTimeout(fontSizeSaveTimer);
  fontSizeSaveTimer = setTimeout(() => {
    fontSizeSaveTimer = null;
    saveFontSize(fontSizeRange.value);
  }, FONT_SIZE_SAVE_DELAY);
});

fontSizeRange.addEventListener('change', () => {
  if (fontSizeSaveTimer) {
    clearTimeout(fontSizeSaveTimer);
    fontSizeSaveTimer = null;
  }
  saveFontSize(fontSizeRange.value);
});

// 在全屏浮层上用滚轮调字号时，同步更新已打开的弹窗
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace !== 'sync' || !changes.fontSize) return;
  if (document.activeElement === fontSizeRange) return;
  renderFontSize(changes.fontSize.newValue);
});

// 重置浮动位置
resetFloatButton.addEventListener('click', () => {
  chrome.storage.sync.remove(
    ['floatPositionVideo', 'floatPositionWindow', 'floatPosition'],
    () => {
      showResetStatus('statusFloatPositionReset');
    }
  );
});

// 打开设置页面
document.getElementById('openSettingsButton').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
});

// 打开文档按钮
document.getElementById('openDocButton').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('doc.html') });
});

// 打开隐私政策（公开页面，供商店审核与安装前查看）
document.getElementById('openPrivacyButton').addEventListener('click', () => {
  chrome.tabs.create({ url: PRIVACY_POLICY_URL });
});
