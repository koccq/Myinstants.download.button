let contentEnabled = localStorage.getItem("myinstants_extension::contentEnabled");
let instantActionButtons = [];
let observer = null;
let image_url = undefined;

let download = (media, name) => {
  chrome.runtime.sendMessage({
    type: "DOWNLOAD",
    url: `https://www.myinstants.com${media}`,
    file: name
  });
}

let download_button_click = (event) => {
  const src = event['srcElement'].parentNode;
  download(src.getAttribute('_download_media'), src.getAttribute('_download_name'));
  return;
};


let contentInstant = (instant) => {
  let ins = instant["ins"]
  const panel = ins.querySelector('.result-page-instant-sharebox');
  const link = ins.querySelector('.instant-link.link-secondary');
  const btn = panel.querySelector('.webshare.instant-action-button');
  const icon = btn.querySelector('.instant-action-button-icon');
  const smallBtn = ins.querySelector('.small-button');

  const onclick = smallBtn.getAttribute("onclick");
  const mat = onclick.match(/play\('([^']+)'/);

  btn.title = `Скачать '${link.textContent}'`;
  instant[1] = btn.getAttribute("onclick");
  btn.removeAttribute("onclick");
  btn.setAttribute('_download_media', mat[1]);
  btn.setAttribute('_download_name', link.textContent);
  btn.addEventListener("click", download_button_click);

  icon.src = image_url;
  icon.alt = `Скачать ${link.textContent}`;
  return;
}

let returnInstant = (instant) => {
  let ins = instant["ins"]
  let fun = instant["ins"]
  const panel = ins.querySelector('.result-page-instant-sharebox');
  const link = ins.querySelector('.instant-link.link-secondary');
  const btn = panel.querySelector('.webshare.instant-action-button');
  const icon = btn.querySelector('.instant-action-button-icon');
  const smallBtn = ins.querySelector('.small-button');

  btn.title = `Поделиться '${link.textContent}'`;
  btn.setAttribute("onclick", fun);
  btn.removeEventListener("click", download_button_click);
  btn.removeAttribute('_download_media');
  btn.removeAttribute('_download_name');
  instant[1] = undefined;
  
  icon.src = "/media/images/icons/share-round.svg";
  icon.alt = `Поделиться ${link.textContent}`;
  return;
}

let content = () => {
  instantActionButtons.forEach(instant => {
    if (!contentEnabled) return;
    contentInstant(instant);
  });
  return;
}

let instantLoad = () => {
  const loadedInstants = document.querySelectorAll('div .instant');
  loadedInstants.forEach(instant => {
    instantActionButtons.push({ins: instant, fun: undefined});
  });

  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        const instants = node.querySelectorAll?.(".instant");
        for (const instant of instants) {
          let v = {ins: instant, fun: undefined}
          if (contentEnabled) contentInstant(v);
          instantActionButtons.push(v);
        }
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  return;
};



let contentStop = () => {
  instantActionButtons.forEach(instant => {
    if (contentEnabled == true) return;
    returnInstant(instant);
  });
  return;
}


async function setContentEnabled(value) {
  contentEnabled = value;
  localStorage.setItem("myinstants_extension::contentEnabled", value);

  if (contentEnabled == true) {
    content();
  } else {
    contentStop();
  };
};

async function contentScriptInit() {
  let data = await chrome.storage.local.get(['setting::contentScriptEnabled']);
  contentEnabled = data['setting::contentScriptEnabled'] ?? false;
  return;
}

async function contentScript() {
  chrome.runtime.sendMessage({type: "CONTENT_READY"}, (_) => {console.log("вкладка добавлена.")});
  return contentEnabled ? content() : null;
}


chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "BTN_UPDATED") {
    setContentEnabled(msg.value);
  }
  return;
});

image_url = chrome.runtime.getURL("icons/download_icon.svg");
instantLoad();
if (contentEnabled == true) {
  content();
};

setContentEnabled(contentEnabled == null ? (() => {setContentEnabled(true); return true})() : contentEnabled);

(async () => {
  await contentScriptInit();
  await contentScript();
})();