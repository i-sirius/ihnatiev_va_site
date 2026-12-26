(() => {
  const AUDIO_DATA_PATH = "files/content/audio.json";
  const AUDIO_SECTION = "church";
  const AUDIO_CATEGORY = "sermons";
  const UI_TEXT = {
    uk: {
      play: "Відтворити",
      retry: "Не вдалося відтворити. Спробувати ще раз",
      empty: "Аудіозаписи проповідей буде додано після перевірки формату.",
      audioLabelPrefix: "Аудіозапис",
      fallbackTitle: "Аудіозапис проповіді",
      text: "Текст",
      transcript: "Конспект",
      unsupported: "Ваш браузер не підтримує аудіопрогравач."
    },
    bg: {
      play: "Пусни",
      retry: "Записът не може да се възпроизведе. Опитайте отново",
      empty: "В момента няма достъпни аудиозаписи на проповеди.", audioLabelPrefix: "Аудиозапис",
      fallbackTitle: "Аудиозапис на проповед", text: "Текст", transcript: "Стенограма",
      unsupported: "Вашият браузър не поддържа възпроизвеждане на аудио."
    },
    en: {
      play: "Play",
      retry: "Playback failed. Try again",
      empty: "Sermon audio recordings. Materials will be added gradually.",
      audioLabelPrefix: "Audio recording",
      fallbackTitle: "Sermon audio recording",
      text: "Text",
      transcript: "Transcript",
      unsupported: "Your browser does not support the audio player."
    }
  };
  var audioItemsCache = null;
  var audioLoadFailed = false;
  const siteUtils = window.SiteUtils || {};
  const isSafeUrl = siteUtils.isSafeUrl || function (value) {
    var raw = String(value || "").trim();
    var normalized;
    var schemeMatch;

    if (!raw) {
      return false;
    }

    normalized = raw.replace(/[\u0000-\u001F\u007F\s]+/g, "").toLowerCase();
    schemeMatch = normalized.match(/^([a-z][a-z0-9+.-]*):/);

    return !schemeMatch || schemeMatch[1] === "http" || schemeMatch[1] === "https";
  };

  function getAudioType(src) {
    var cleanSrc = String(src || "").split("#")[0].split("?")[0].toLowerCase();

    if (/\.m4a$|\.mp4$|\.aac$/.test(cleanSrc)) {
      return "audio/mp4";
    }

    if (/\.ogg$|\.oga$/.test(cleanSrc)) {
      return "audio/ogg";
    }

    if (/\.wav$/.test(cleanSrc)) {
      return "audio/wav";
    }

    return "audio/mpeg";
  }

  function getLocale() {
    return document.documentElement.lang || "uk";
  }

  function getUiText(key) {
    var locale = getLocale();
    var texts = UI_TEXT[locale] || UI_TEXT.uk;

    return texts[key] || UI_TEXT.uk[key] || "";
  }

  function getLocalizedField(item, fieldName) {
    if (!item) return "";
    var suffix = { en: "En", bg: "Bg" }[getLocale()] || "";
    var values = [item[fieldName + suffix], item[fieldName], item[fieldName + "En"]];
    return values.find(function (value) { return typeof value === "string" && value.trim(); }) || "";
  }

  function getLocalizedTags(item) {
    var localized = { bg: item.tagsBg, en: item.tagsEn }[getLocale()];
    return [localized, item.tags, item.tagsEn].find(function (tags) {
      return Array.isArray(tags) && tags.length;
    }) || [];
  }

  function normalizeItems(payload) {
    if (Array.isArray(payload)) {
      return payload;
    }

    if (payload && typeof payload === "object" && Array.isArray(payload.items)) {
      return payload.items;
    }

    return [];
  }

  function isRenderableAudioItem(item) {
    return Boolean(
      item &&
        typeof item === "object" &&
        item.enabled !== false &&
        item.section === AUDIO_SECTION &&
        item.category === AUDIO_CATEGORY &&
        typeof item.src === "string" &&
        item.src.trim() &&
        isSafeUrl(item.src)
    );
  }

  function getDateSortValue(item) {
    var rawDate = item && item.date ? String(item.date).trim() : "";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      return "";
    }

    return rawDate;
  }

  function sortAudioItemsByNewest(items) {
    var wrappedItems = items.slice().map(function (item, index) {
      return {
        item: item,
        index: index,
        date: getDateSortValue(item)
      };
    });

    wrappedItems.sort(function (left, right) {
      if (left.date && right.date && left.date !== right.date) {
        return left.date < right.date ? 1 : -1;
      }

      if (left.date && !right.date) {
        return -1;
      }

      if (!left.date && right.date) {
        return 1;
      }

      return left.index - right.index;
    });

    return wrappedItems.map(function (entry) {
      return entry.item;
    });
  }

  function createTextElement(tagName, text, className) {
    var element = document.createElement(tagName);

    if (className) {
      element.className = className;
    }

    element.textContent = text;
    return element;
  }

  function createMeta(item) {
    var metaParts = [];
    var meta = document.createElement("p");

    meta.className = "audio-card-meta";

    if (item.date) {
      metaParts.push(item.date);
    }

    if (item.duration) {
      metaParts.push(item.duration);
    }

    meta.textContent = metaParts.join(" · ");
    return metaParts.length ? meta : null;
  }

  function createTags(tags) {
    var list;

    if (!Array.isArray(tags) || !tags.length) {
      return null;
    }

    list = document.createElement("ul");
    list.className = "audio-tags";

    tags.forEach(function (tag) {
      if (typeof tag !== "string" || !tag.trim()) {
        return;
      }

      list.appendChild(createTagItem(tag.trim()));
    });

    return list.children.length ? list : null;
  }

  function createTagItem(tag) {
    var item = document.createElement("li");
    var link = document.createElement("a");
    var query = encodeURIComponent(tag).replace(/'/g, "%27");

    link.className = "audio-tag-link";
    link.href = "search.html?q=" + query;
    link.textContent = tag;
    item.appendChild(link);

    return item;
  }

  function createActionLink(url, label) {
    var link;

    if (!url || !isSafeUrl(url)) {
      return null;
    }

    link = document.createElement("a");
    link.className = "audio-card-link";
    link.href = String(url).trim();
    link.textContent = label;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function getAudioCardId(item) {
    var id = item && item.id ? String(item.id).trim() : "";

    return id ? "audio-" + id : "";
  }

  function labelStartButton(button, title) {
    var label = getUiText(button.classList.contains("is-retry") ? "retry" : "play") + ": " + title;
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  function createAudioPlayer(item, audio, title) {
    var player = document.createElement("div");
    var source = document.createElement("source");
    var start = document.createElement("button");

    player.className = "audio-card-player";
    start.className = "audio-card-start";
    start.type = "button";
    labelStartButton(start, title);
    source.type = item.type || getAudioType(item.src);
    player.appendChild(start);
    player.appendChild(audio);

    function offerRetry() {
      if (!start.hidden) return;
      var hadFocus = document.activeElement === audio;
      start.classList.add("is-retry");
      labelStartButton(start, player.parentNode.querySelector(".audio-card-title").textContent);
      start.hidden = false;
      source.remove();
      audio.load();
      if (hadFocus) start.focus();
    }

    source.addEventListener("error", offerRetry);
    audio.addEventListener("error", offerRetry);
    start.addEventListener("click", function () {
      var hadFocus = document.activeElement === start;
      start.hidden = true;
      source.src = item.src.trim();
      audio.appendChild(source);
      // Start within this gesture so Safari can authorize audible playback.
      audio.load();
      var playback = audio.play();
      if (hadFocus) audio.focus();
      if (playback) {
        playback.catch(function (error) {
          if (error.name !== "AbortError") offerRetry();
        });
      }
    });
    return player;
  }

  function createAudioCard(item) {
    var card = document.createElement("article");
    var cardId = getAudioCardId(item);
    var locale = getLocale();
    var localizedTitle = getLocalizedField(item, "title") || getUiText("fallbackTitle");
    var title = createTextElement("h3", localizedTitle, "audio-card-title");
    var meta = createMeta(item);
    var audio = document.createElement("audio");
    var actions = document.createElement("div");
    var textLink = createActionLink(item.textUrl, getUiText("text"));
    var transcriptLink = createActionLink(item.transcriptUrl, getUiText("transcript"));
    var tags = createTags(getLocalizedTags(item));
    var description = getLocalizedField(item, "description");

    card.audioItem = item;
    card.className = "audio-card";
    card.lang = locale;
    if (cardId) {
      card.id = cardId;
    }
    card.appendChild(title);

    if (meta) {
      card.appendChild(meta);
    }

    if (description) {
      card.appendChild(createTextElement("p", description, "audio-card-description"));
    }

    audio.controls = true;
    audio.preload = "none";
    audio.lang = locale;
    audio.setAttribute("aria-label", getUiText("audioLabelPrefix") + ": " + localizedTitle);
    audio.appendChild(document.createTextNode(getUiText("unsupported")));
    card.appendChild(createAudioPlayer(item, audio, localizedTitle));

    actions.className = "audio-card-actions";
    if (textLink) {
      textLink.dataset.audioLabel = "text";
      actions.appendChild(textLink);
    }
    if (transcriptLink) {
      transcriptLink.dataset.audioLabel = "transcript";
      actions.appendChild(transcriptLink);
    }
    if (actions.children.length) {
      card.appendChild(actions);
    }

    if (tags) {
      card.appendChild(tags);
    }

    return card;
  }

  function clearTargetCards(container) {
    var targets = container.querySelectorAll(".audio-card--target");
    var index;

    for (index = 0; index < targets.length; index += 1) {
      targets[index].classList.remove("audio-card--target");
    }
  }

  function handleAudioHash(container) {
    const targetId = siteUtils.getHashTargetId();
    clearTargetCards(container);
    if (targetId !== container.id && targetId.indexOf("audio-") !== 0) {
      return;
    }

    const target = targetId === container.id ? container : document.getElementById(targetId);
    if (!target || !container.contains(target)) {
      return;
    }

    container.open = true;
    siteUtils.resolveMaterialTarget(target, (element) => {
      if (element !== container) {
        element.classList.add("audio-card--target");
      }
    });
  }

  function setEmptyState(container, message) {
    var list = container.querySelector("[data-audio-list]");

    if (!list) {
      return;
    }

    while (list.firstChild) {
      list.removeChild(list.firstChild);
    }

    list.appendChild(createTextElement("p", message || getUiText("empty"), "audio-empty"));
  }

  function renderAudioItems(container, items) {
    var list = container.querySelector("[data-audio-list]");
    var renderableItems = sortAudioItemsByNewest(items.filter(isRenderableAudioItem));

    if (!list) {
      return;
    }

    if (!renderableItems.length) {
      setEmptyState(container, getUiText("empty"));
      handleAudioHash(container);
      return;
    }

    while (list.firstChild) {
      list.removeChild(list.firstChild);
    }

    renderableItems.forEach(function (item) {
      list.appendChild(createAudioCard(item));
    });

    handleAudioHash(container);
  }

  function refreshAudioLocale(container) {
    if (!container) {
      return;
    }

    if (Array.isArray(audioItemsCache)) {
      // Update labels in place: replacing/moving <audio> interrupts playback.
      container.querySelectorAll(".audio-card").forEach(function (card) {
        var item = card.audioItem;
        if (!item) return;
        var title = getLocalizedField(item, "title") || getUiText("fallbackTitle");
        var audio = card.querySelector("audio");
        card.lang = getLocale();
        card.querySelector(".audio-card-title").textContent = title;
        audio.lang = getLocale();
        audio.setAttribute("aria-label", getUiText("audioLabelPrefix") + ": " + title);
        labelStartButton(card.querySelector(".audio-card-start"), title);
        Array.from(audio.childNodes).forEach(function (node) {
          if (node.nodeType === 3) node.textContent = getUiText("unsupported");
        });
        var description = getLocalizedField(item, "description");
        var paragraph = card.querySelector(".audio-card-description");
        if (description) {
          if (!paragraph) {
            paragraph = createTextElement("p", "", "audio-card-description");
            card.insertBefore(paragraph, audio.parentNode);
          }
          paragraph.textContent = description;
        } else if (paragraph) {
          paragraph.remove();
        }
        card.querySelectorAll("[data-audio-label]").forEach(function (link) {
          link.textContent = getUiText(link.dataset.audioLabel);
        });
        var oldTags = card.querySelector(".audio-tags");
        var newTags = createTags(getLocalizedTags(item));
        if (oldTags && newTags) oldTags.replaceWith(newTags);
        else if (oldTags) oldTags.remove();
        else if (newTags) card.appendChild(newTags);
      });
      if (!container.querySelector(".audio-card")) {
        setEmptyState(container, getUiText("empty"));
      }
      return;
    }

    if (audioLoadFailed) {
      setEmptyState(container, getUiText("empty"));
      handleAudioHash(container);
    }
  }

  function watchAudioLocale(container) {
    var activeLocale = getLocale();

    function refreshIfLocaleChanged() {
      var nextLocale = getLocale();

      if (nextLocale === activeLocale) {
        return;
      }

      activeLocale = nextLocale;
      refreshAudioLocale(container);
    }

    if (window.MutationObserver) {
      new MutationObserver(refreshIfLocaleChanged).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["lang"]
      });
    }

    document.addEventListener("site:localechange", refreshIfLocaleChanged);
  }

  function initAudioContent() {
    var container = document.querySelector('[data-audio-section="church-sermons"]');

    if (!container) {
      return;
    }

    // Media events do not bubble. Capture playback from both native and custom controls.
    container.addEventListener("playing", function (event) {
      var current = event.target;
      if (current.tagName !== "AUDIO" || current.paused) return;

      container.querySelectorAll("audio").forEach(function (audio) {
        if (audio !== current && !audio.paused) audio.pause();
      });
    }, true);

    watchAudioLocale(container);
    handleAudioHash(container);
    window.addEventListener("hashchange", function () {
      handleAudioHash(container);
    });

    if (!window.fetch) {
      return;
    }

    fetch(AUDIO_DATA_PATH)
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Failed to load audio content");
        }
        return response.json();
      })
      .then(function (payload) {
        audioItemsCache = normalizeItems(payload);
        audioLoadFailed = false;
        renderAudioItems(container, audioItemsCache);
      })
      .catch(function () {
        audioLoadFailed = true;
        setEmptyState(container, getUiText("empty"));
        handleAudioHash(container);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAudioContent);
  } else {
    initAudioContent();
  }
})();
