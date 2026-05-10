let contentScriptEnabled = false;
// main-code


async function getTabs() {
  const tabs = await chrome.storage.session.get("tabs::client");
  return tabs["tabs::client"] ?? {};
}

async function sendMessage(tabId, value) {
  let sTabID = parseInt(tabId);
  return await chrome.tabs.sendMessage(sTabID, value);
}

async function setBtnStatus(enabled) {
  contentScriptEnabled = enabled;
  await chrome.storage.local.set({'setting::contentScriptEnabled': enabled});

  Object.entries(await getTabs()).forEach(([key, _]) => {
      sendMessage(key, {
        type: "BTN_UPDATED",
        value: contentScriptEnabled
      });
  });
  return;
}

async function updateBtnVisual() {
  let icons = contentScriptEnabled ? {
    "16": "icons/icon16a.png",
    "32": "icons/icon32a.png",
    "48": "icons/icon48a.png",
    "128": "icons/icon128a.png"
  } : {
    "16": "icons/icon16.png",
    "32": "icons/icon32.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  };
  let t = contentScriptEnabled ? "вкл." : "выкл.";

  await chrome.action.setIcon({
    path: icons
  });
  await chrome.action.setTitle({
    title: t
  });

  return;
}

(async () => {
  let value = await chrome.storage.local.get('setting::contentScriptEnabled');
  
  if (value != undefined || value != null) {
    contentScriptEnabled = value['setting::contentScriptEnabled'];
  } else {
    await chrome.storage.local.set({'setting::contentScriptEnabled': false});
    contentScriptEnabled = false;
  }
  updateBtnVisual();
})();
console.log("background.js запущен.")
console.log(`сохраненное состояние кнопки: ${contentScriptEnabled ? "вкл." : "выкл."}`)

// ----------

chrome.action.onClicked.addListener((tab) => {
  setBtnStatus(!contentScriptEnabled);
  updateBtnVisual();
});

chrome.runtime.onMessage.addListener(async (msg, sender, sendResponse) => {
  if (msg.type === "DOWNLOAD") {
    chrome.downloads.download({
      url: msg.url,
      filename: msg.file + '.mp3',
      saveAs: false
    });
    return;
  };
  if (msg.type != "CONTENT_READY") return;

  const tabId = sender.tab.id;
  const data = await chrome.storage.session.get("tabs::client");
  const activeTabs = data["tabs::client"] ?? {};

  activeTabs[tabId] = {
    url: msg.url,
    time: Date.now()
  };
  console.log(`новая вкладка была подключена: ${tabId}.`);
  await chrome.storage.session.set({'tabs::client': activeTabs});
  sendResponse({
    ok: true
  });
  return;
});

chrome.tabs.onRemoved.addListener(async(tabId) => {
  const data = await chrome.storage.session.get("tabs::client");
  const activeTabs = data["tabs::client"] ?? {};

  if (activeTabs[tabId]) {
    delete activeTabs[tabId];
    await chrome.storage.session.set({'tabs::client': activeTabs});
    console.log(`вкладка ${tabId} была отключена.`);
  }
  return;
});