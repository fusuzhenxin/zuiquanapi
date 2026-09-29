(function () {
  var ORIGIN = "https://www.zuiquanapi.com";
  var SITES = window.SITES || [];
  var SPONSORED = window.SPONSORED || [];
  var BOOT = window.BOOT || {};
  var votes = BOOT.votes || {};
  var statusMap = BOOT.status || {};
  var userVotes = {};
  try {
    userVotes = JSON.parse(localStorage.getItem("zq-user-votes") || "{}");
  } catch (err) {
    userVotes = {};
  }

  var PROVIDERS = {
    openai: { label: "OpenAI", statusUrl: "https://status.openai.com/" },
    anthropic: { label: "Claude", statusUrl: "https://status.claude.com/" },
    gemini: { label: "Gemini", statusUrl: "https://aistudio.google.com/status" },
    moonshot: { label: "Kimi", statusUrl: "https://status.moonshot.cn/" },
    xai: { label: "xAI/Grok", statusUrl: "https://status.x.ai/" },
    deepseek: { label: "DeepSeek", statusUrl: "https://status.deepseek.com/" }
  };

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmt(value) {
    var number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString("zh-CN") : "-";
  }

  function withUnit(value, unit) {
    if (value == null || value === "") return "-";
    var number = Number(value);
    if (!Number.isFinite(number)) return "-";
    return number.toLocaleString("zh-CN") + unit;
  }

  function goUrl(id, extra) {
    var query = new URLSearchParams(extra || {});
    return ORIGIN + "/go/" + id + "?" + query.toString();
  }

  function detailPath(id) {
    var path = String(location.pathname || "").replace(/\\/g, "/");
    if (/\/site\/[^/]+\.html$/i.test(path)) return id + ".html";
    if (/\/guides\//i.test(path)) return "../site/" + id + ".html";
    return "site/" + id + ".html";
  }

  function visitUrl(site) {
    if (site && /^https?:\/\//i.test(site.url || "")) return site.url;
    return goUrl(site.id, { traffic: "detail" });
  }

  function directUrl(id) {
    var lists = [window.SITES || [], window.SPONSORED || [], window.FEATURED || []];
    var number = Number(id);
    for (var i = 0; i < lists.length; i++) {
      var list = lists[i];
      for (var j = 0; j < list.length; j++) {
        if (Number(list[j].id) === number && /^https?:\/\//i.test(list[j].url || "")) return list[j].url;
      }
    }
    return goUrl(number, { traffic: "card" });
  }

  function siteById(id) {
    id = Number(id);
    for (var i = 0; i < SITES.length; i++) {
      if (Number(SITES[i].id) === id) return SITES[i];
    }
    return null;
  }

  function voteOf(id) {
    var row = votes[id] || votes[String(id)] || { up: 0, down: 0 };
    var up = Number(row.up) || 0;
    var down = Number(row.down) || 0;
    var mine = userVotes[id] || userVotes[String(id)];
    return { up: up, down: down, mine: mine || "" };
  }

  function statusOf(id) {
    return statusMap[id] || statusMap[String(id)] || null;
  }

  function saveUserVotes() {
    localStorage.setItem("zq-user-votes", JSON.stringify(userVotes));
  }

  function renderVotes(root) {
    var cards;
    if (root && root.matches && root.matches('a[data-votable="1"]')) cards = [root];
    else cards = (root || document).querySelectorAll('a[data-votable="1"]');
    cards.forEach(function (card) {
      var slot = card.querySelector('[data-slot="vote"]');
      if (!slot) return;
      var id = card.dataset.siteId;
      var vote = voteOf(id);
      var net = vote.up - vote.down;
      var upClass = vote.mine === "up"
        ? "border-emerald-500 text-emerald-600 bg-emerald-500/10"
        : "border-slate-300 bg-white text-slate-700";
      var downClass = vote.mine === "down"
        ? "border-red-500 text-red-600 bg-red-500/10"
        : "border-slate-300 bg-white text-slate-700";
      var netClass = net > 0 ? "text-emerald-600" : net < 0 ? "text-red-600" : "text-slate-500";
      var disabled = vote.mine ? ' disabled style="opacity:.55;cursor:not-allowed"' : "";
      slot.innerHTML =
        '<div class="flex items-center gap-2 flex-wrap" data-vote-root>' +
        '<button type="button" data-vote="up" class="cursor-pointer rounded-[10px] border px-2 py-1 text-xs font-bold ' + upClass + '"' + disabled + ">👍 " + vote.up + "</button>" +
        '<button type="button" data-vote="down" class="cursor-pointer rounded-[10px] border px-2 py-1 text-xs font-bold ' + downClass + '"' + disabled + ">👎 " + vote.down + "</button>" +
        '<span class="text-xs font-bold ' + netClass + '">' + (net > 0 ? "+" : "") + net + "</span>" +
        "</div>";
    });
  }

  function statusBadge(row) {
    if (!row) {
      return '<span class="inline-flex items-center gap-1 rounded-full bg-slate-400/15 px-2 py-1 text-[11px] text-slate-500">○ 无监控</span>';
    }
    if (row.online === 1 || row.online === true || row.online === "1") {
      return '<span class="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-600">● 在线</span>';
    }
    if (row.online === 0 || row.online === false || row.online === "0") {
      return '<span class="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-1 text-[11px] font-semibold text-red-600">○ 离线</span>';
    }
    return '<span class="inline-flex items-center gap-1 rounded-full bg-slate-400/15 px-2 py-1 text-[11px] text-slate-500">○ 无监控</span>';
  }

  function renderStatus(root) {
    (root || document).querySelectorAll("a[data-site-id]").forEach(function (card) {
      var slot = card.querySelector('[data-slot="status"]');
      if (!slot || slot.dataset.ready === "1") return;
      var row = statusOf(card.dataset.siteId);
      if (!row && !slot.classList.contains("ml-auto")) {
        slot.innerHTML = statusBadge(null);
      } else if (row || slot.classList.contains("ml-auto")) {
        slot.innerHTML = statusBadge(row);
      }
      slot.dataset.ready = "1";
    });
  }

  function renderMonitors(root) {
    (root || document).querySelectorAll("a[data-site-id]").forEach(function (card) {
      var slot = card.querySelector('[data-slot="monitor"]');
      if (!slot || slot.dataset.ready === "1") return;
      var row = statusOf(card.dataset.siteId);
      if (!row) return;
      slot.dataset.ready = "1";
      slot.innerHTML =
        '<button type="button" data-toggle class="mt-1 inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-[10px] border-0 bg-brand/10 px-2.5 py-1.5 text-xs font-bold text-brand">📊 监控详情</button>' +
        '<div data-panel class="mt-2 hidden rounded-[10px] border border-slate-200 bg-slate-50 p-2.5">' +
        '<div class="flex gap-2">' +
        '<div class="flex-1 rounded-lg border border-slate-200 bg-white p-1.5 text-center"><div class="text-sm font-bold">' + withUnit(row.uptime, "%") + '</div><div class="text-[11px] text-slate-500">7天可用率</div></div>' +
        '<div class="flex-1 rounded-lg border border-slate-200 bg-white p-1.5 text-center"><div class="text-sm font-bold">' + withUnit(row.avgMs != null ? row.avgMs : row.avg_ms, "ms") + '</div><div class="text-[11px] text-slate-500">平均响应</div></div>' +
        '<div class="flex-1 rounded-lg border border-slate-200 bg-white p-1.5 text-center"><div class="text-sm font-bold">' + withUnit(row.ms != null ? row.ms : row.latestMs, "ms") + '</div><div class="text-[11px] text-slate-500">最新响应</div></div>' +
        "</div>" +
        '<div data-timeline class="mt-2 flex h-3 gap-px"><span class="text-[11px] text-slate-400">展开后加载…</span></div>' +
        "</div>";
    });
  }

  function renderOpenLinks(root) {
    (root || document).querySelectorAll("a[data-site-id]").forEach(function (card) {
      if (card.querySelector("[data-open-site]")) return;
      var href = card.getAttribute("href") || "";
      if (/^https?:\/\//i.test(href)) return;
      if (!/\d+\.html(?:$|[?#])/i.test(href)) return;
      var button = document.createElement("button");
      button.type = "button";
      button.setAttribute("data-open-site", directUrl(card.dataset.siteId));
      button.className = "relative mt-1 inline-flex w-fit shrink-0 cursor-pointer items-center rounded-lg border border-brand/30 bg-white px-2.5 py-1 text-xs font-bold text-brand hover:border-brand hover:bg-brand/10";
      button.textContent = "打开站点";
      card.appendChild(button);
    });
  }

  function hydrate(root) {
    renderVotes(root);
    renderStatus(root);
    renderMonitors(root);
    renderOpenLinks(root);
    bindLogoFallback(root);
  }

  document.addEventListener("click", function (event) {
    var openBtn = event.target.closest("[data-open-site]");
    if (openBtn) {
      event.preventDefault();
      event.stopPropagation();
      var url = openBtn.getAttribute("data-open-site");
      if (!url) return;
      var tab = window.open(url, "_blank", "noopener,noreferrer");
      if (tab) tab.opener = null;
      return;
    }
    var voteBtn = event.target.closest("[data-vote]");
    if (voteBtn) {
      event.preventDefault();
      event.stopPropagation();
      var card = voteBtn.closest("a[data-site-id]");
      if (!card || voteBtn.disabled) return;
      var id = String(card.dataset.siteId);
      if (userVotes[id]) return;
      var kind = voteBtn.dataset.vote;
      var row = votes[id] || votes[Number(id)] || { up: 0, down: 0 };
      row = { up: Number(row.up) || 0, down: Number(row.down) || 0 };
      row[kind] += 1;
      votes[id] = row;
      userVotes[id] = kind;
      saveUserVotes();
      renderVotes(card);
      bumpGlobal(kind);
      return;
    }
    var toggle = event.target.closest("[data-toggle]");
    if (toggle) {
      event.preventDefault();
      event.stopPropagation();
      var panel = toggle.parentElement.querySelector("[data-panel]");
      if (!panel) return;
      panel.classList.toggle("hidden");
      if (!panel.classList.contains("hidden")) {
        loadTimeline(panel, toggle.closest("a[data-site-id]").dataset.siteId);
      }
    }
  });

  function loadTimeline(panel, id) {
    var box = panel.querySelector("[data-timeline]");
    if (!box || box.dataset.loaded === "1") return;
    box.dataset.loaded = "1";
    fetch(ORIGIN + "/api/site-checks?site_id=" + encodeURIComponent(id))
      .then(function (res) { return res.ok ? res.json() : Promise.reject(); })
      .then(function (data) {
        var checks = data.checks || [];
        if (!checks.length) {
          box.innerHTML = '<span class="text-[11px] text-slate-400">暂无数据</span>';
          return;
        }
        box.innerHTML = checks.map(function (item) {
          var when = new Date(item.checkedAt).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
          var title = when + " · " + (item.online ? "正常" : "异常") + (item.ms ? " · " + item.ms + "ms" : "");
          return '<div class="timeline-segment ' + (item.online ? "segment-online" : "segment-offline") + '" title="' + esc(title) + '"></div>';
        }).join("");
      })
      .catch(function () {
        box.innerHTML = '<span class="text-[11px] text-slate-400">暂无数据</span>';
      });
  }

  function globalBag() {
    return BOOT.global || BOOT.stats || {};
  }

  function setStat(name, primary, alternate) {
    var el = document.querySelector('[data-stat="' + name + '"]');
    if (!el) return;
    el.textContent = primary;
    if (!alternate) return;
    el.dataset.primary = primary;
    el.dataset.alternate = alternate;
    el.title = "悬停查看总量";
    el.tabIndex = 0;
    el.classList.add("rounded-md", "px-1", "transition-all", "duration-200", "hover:bg-slate-100", "hover:text-brand");
    el.addEventListener("mouseenter", function () { el.textContent = el.dataset.alternate; });
    el.addEventListener("mouseleave", function () { el.textContent = el.dataset.primary; });
    el.addEventListener("focus", function () { el.textContent = el.dataset.alternate; });
    el.addEventListener("blur", function () { el.textContent = el.dataset.primary; });
  }

  function bumpGlobal(kind) {
    var bag = globalBag();
    if (bag.totalVotes != null) bag.totalVotes = Number(bag.totalVotes) + 1;
    if (kind === "up" && bag.totalUp != null) bag.totalUp = Number(bag.totalUp) + 1;
    if (kind === "down" && bag.totalDown != null) bag.totalDown = Number(bag.totalDown) + 1;
    var box = document.querySelector('[data-stat="votes"]');
    if (!box) return;
    var total = box.querySelector("[data-votes-total]");
    var up = box.querySelector("[data-votes-up]");
    var down = box.querySelector("[data-votes-down]");
    if (total) total.textContent = "投票: " + fmt(bag.totalVotes);
    if (up) up.textContent = "👍 " + fmt(bag.totalUp);
    if (down) down.textContent = "👎 " + fmt(bag.totalDown);
  }

  function fillStats() {
    var bag = globalBag();
    if (!bag || bag.todayUv == null && bag.totalVotes == null) return;
    setStat("uv", "今日访问: " + fmt(bag.todayUv), "总访问: " + fmt(bag.totalUv));
    setStat("clicks", "有效跳转: " + fmt(bag.todayClicks), "总跳转: " + fmt(bag.totalClicks));
    setStat("online", "在线网站: " + fmt(bag.online));
    setStat("checks", "检查: " + fmt(bag.totalChecks));
    var box = document.querySelector('[data-stat="votes"]');
    if (!box) return;
    var total = box.querySelector("[data-votes-total]");
    var up = box.querySelector("[data-votes-up]");
    var down = box.querySelector("[data-votes-down]");
    if (total) total.textContent = "投票: " + fmt(bag.totalVotes);
    if (up) up.textContent = "👍 " + fmt(bag.totalUp);
    if (down) down.textContent = "👎 " + fmt(bag.totalDown);
  }

  function fillOfficial() {
    var host = document.getElementById("official-status");
    var list = BOOT.official;
    if (!host || !list) return;
    var rows = Array.isArray(list) ? list : Object.keys(list).map(function (key) {
      return Object.assign({ provider: key }, list[key]);
    });
    if (!rows.length) return;
    host.classList.remove("hidden");
    host.classList.add("flex");
    host.innerHTML = rows.map(function (row) {
      var meta = PROVIDERS[row.provider] || { label: row.provider, statusUrl: row.statusUrl || "" };
      var dot = row.status === "degraded" ? "bg-amber-400" : (row.online ? "bg-emerald-500" : "bg-red-500");
      var note = row.status === "degraded"
        ? '<span class="text-amber-600">（降级）</span>'
        : (row.online ? "" : '<span class="text-red-600">（异常）</span>');
      var inner = '<span class="inline-block h-2 w-2 shrink-0 rounded-full ' + dot + '"></span>' + esc(meta.label) + note;
      if (meta.statusUrl) {
        return '<a href="' + esc(meta.statusUrl) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-sub no-underline hover:text-brand">' + inner + "</a>";
      }
      return '<span class="inline-flex items-center gap-1.5">' + inner + "</span>";
    }).join("");
  }

  function logoSrc(logo) {
    var value = String(logo || "");
    if (/^https?:\/\//i.test(value)) return value;
    if (/^images\//i.test(value)) {
      var path = String(location.pathname || "").replace(/\\/g, "/");
      if (/\/site\//i.test(path) || /\/guides\//i.test(path)) return "../" + value;
      return value;
    }
    return value;
  }

  function logoHtml(logo, sizeClass, name) {
    var src = logoSrc(logo);
    if (/^(https?:\/\/|images\/|\.\.\/images\/)/i.test(src)) {
      return '<img src="' + esc(src) + '" alt="' + esc(name || "") + '" class="' + sizeClass + '" referrerpolicy="no-referrer">';
    }
    var mark = String(logo || "").trim();
    if (!mark || mark === "?" || mark === "🌐") mark = String(name || "站").trim().slice(0, 1) || "站";
    return esc(mark);
  }

  function bindLogoFallback(root) {
    (root || document).querySelectorAll("img").forEach(function (img) {
      if (img.dataset.logoBound) return;
      img.dataset.logoBound = "1";
      function fail() {
        if (!img.parentElement) return;
        var card = img.closest("a, button");
        var nameNode = card && card.querySelector("p, strong");
        var name = (nameNode && nameNode.textContent || img.alt || "站").trim();
        var mark = document.createElement("span");
        mark.className = "text-lg font-extrabold leading-none text-brand";
        mark.textContent = name.slice(0, 1) || "站";
        img.replaceWith(mark);
      }
      if (img.complete && img.naturalWidth === 0) fail();
      else img.addEventListener("error", fail);
    });
  }

  function openRandom(site) {
    var picked = site || SITES[Math.floor(Math.random() * SITES.length)];
    if (!picked) return;
    if (String(picked.description || "").trim()) {
      location.href = detailPath(picked.id);
      return;
    }
    window.open(visitUrl(picked), "_blank", "noopener,noreferrer");
  }

  var searchPanel = null;
  var detailLayer = null;
  var explainLayer = null;

  function closeSearch() {
    if (searchPanel) searchPanel.remove();
    searchPanel = null;
  }

  function closeDetail() {
    if (detailLayer) detailLayer.remove();
    detailLayer = null;
  }

  function positionSearch(anchor) {
    if (!searchPanel) return;
    var rect = anchor.getBoundingClientRect();
    var spaceBelow = window.innerHeight - rect.bottom - 12;
    var height = Math.min(480, Math.max(220, Math.min(480, Math.max(spaceBelow, rect.top - 12))));
    var below = spaceBelow >= 260;
    searchPanel.style.left = rect.left + "px";
    searchPanel.style.width = rect.width + "px";
    searchPanel.style.maxHeight = height + "px";
    searchPanel.style.top = (below ? rect.bottom + 8 : Math.max(8, rect.top - height - 8)) + "px";
  }

  function resultRow(site) {
    var row = statusOf(site.id);
    var online = row ? row.online : site.online;
    var stateClass = online === 1 || online === true ? "text-emerald-600" : online === 0 || online === false ? "text-red-600" : "text-slate-400";
    var stateText = online === 1 || online === true ? "● 在线" : online === 0 || online === false ? "○ 离线" : "无监控";
    var vote = voteOf(site.id);
    var net = vote.up - vote.down;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-brand/5";
    button.innerHTML =
      '<span class="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-white font-bold text-brand">' + logoHtml(site.logo, "h-full w-full object-contain bg-white p-0.5", site.name) + "</span>" +
      '<span class="min-w-0 flex-1"><span class="flex items-center gap-2"><strong class="truncate text-sm text-ink">' + esc(site.name) + "</strong>" +
      (site.is_promoted ? '<em class="not-italic rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">赞助</em>' : "") +
      '</span><span class="mt-0.5 block truncate text-xs text-brand">' + esc(site.domain || site.url) + "</span></span>" +
      '<span class="shrink-0 text-right text-[11px] leading-5 text-slate-500"><span class="' + stateClass + '">' + stateText + '</span><br>👍 ' +
      (net > 0 ? "+" : "") + net + " · " + withUnit(row && row.uptime != null ? row.uptime : site.uptime, "%") + "</span>";
    button.addEventListener("click", function () {
      closeSearch();
      if (String(site.description || "").trim()) location.href = detailPath(site.id);
      else openDetail(site);
    });
    return button;
  }

  function openDetail(site) {
    closeDetail();
    var row = statusOf(site.id) || {};
    var vote = voteOf(site.id);
    var net = vote.up - vote.down;
    var online = row.online != null ? row.online : site.online;
    var state = online === 1 || online === true ? "在线" : online === 0 || online === false ? "离线" : "无监控";
    var stateClass = online === 1 || online === true ? "text-emerald-600" : online === 0 || online === false ? "text-red-600" : "text-slate-500";
    var uptime = row.uptime != null ? row.uptime : site.uptime;
    var avg = row.avgMs != null ? row.avgMs : row.avg_ms != null ? row.avg_ms : site.avg_ms;
    detailLayer = document.createElement("div");
    detailLayer.className = "fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4";
    detailLayer.innerHTML =
      '<div class="max-h-[88vh] w-full max-w-[560px] overflow-y-auto rounded-3xl bg-white p-6 text-left shadow-2xl sm:p-7">' +
      '<div class="flex items-start gap-3">' +
      '<span class="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-xl font-bold text-brand">' + logoHtml(site.logo, "h-full w-full object-contain bg-white p-1", site.name) + "</span>" +
      '<div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><h2 class="m-0 text-xl font-extrabold text-ink">' + esc(site.name) + "</h2>" +
      (site.is_promoted ? '<span class="rounded bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">赞助</span>' : "") +
      '</div><p class="m-0 mt-1 truncate text-sm text-brand">' + esc(site.domain || site.url) + "</p></div>" +
      '<button type="button" data-close class="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-500">关闭</button></div>' +
      '<div class="mt-5 grid grid-cols-4 gap-2 text-center text-xs">' +
      '<div class="rounded-xl bg-slate-50 p-2"><strong class="' + stateClass + '">' + state + '</strong><div class="mt-1 text-slate-400">当前状态</div></div>' +
      '<div class="rounded-xl bg-slate-50 p-2"><strong>' + withUnit(uptime, "%") + '</strong><div class="mt-1 text-slate-400">7天可用率</div></div>' +
      '<div class="rounded-xl bg-slate-50 p-2"><strong>👍 ' + (net > 0 ? "+" : "") + net + '</strong><div class="mt-1 text-slate-400">评价净值</div></div>' +
      '<div class="rounded-xl bg-slate-50 p-2"><strong>' + withUnit(avg, "ms") + '</strong><div class="mt-1 text-slate-400">平均响应</div></div>' +
      "</div>" +
      '<p class="mt-5 whitespace-pre-line text-sm leading-7 text-sub">' + esc(site.description || "暂无更多描述") + "</p>" +
      '<div class="mt-5 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">' +
      (String(site.description || "").trim() ? '<a class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-ink no-underline hover:border-brand hover:text-brand" href="' + esc(detailPath(site.id)) + '">查看详情页</a>' : '') +
      '<a class="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white no-underline hover:bg-teal-700" target="_blank" rel="sponsored noopener noreferrer" href="' +
      esc(visitUrl(site)) + '">访问站点 →</a></div></div>';
    detailLayer.addEventListener("click", function (event) {
      if (event.target === detailLayer || event.target.closest("[data-close]")) closeDetail();
    });
    document.body.appendChild(detailLayer);
  }

  function searchSites(query) {
    var q = query.trim().toLowerCase();
    if (!q) return SPONSORED.slice();
    var scored = [];
    SITES.forEach(function (site) {
      var name = String(site.name || "").toLowerCase();
      var domain = String(site.domain || "").toLowerCase();
      var desc = String(site.description || "").toLowerCase();
      var tag = String(site.tag || "").toLowerCase();
      var score = 0;
      if (name === q) score += 1000;
      else if (name.indexOf(q) >= 0) score += 200;
      if (domain.indexOf(q) >= 0) score += 120;
      if (tag.indexOf(q) >= 0) score += 40;
      if (desc.indexOf(q) >= 0) score += 20;
      if (score) scored.push({ site: site, score: score });
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, 30).map(function (item) { return item.site; });
  }

  function openSearch(anchor, query) {
    closeSearch();
    var results = searchSites(query);
    var sponsored = !query.trim();
    searchPanel = document.createElement("div");
    searchPanel.className = "fixed z-[9998] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-[0_18px_45px_rgba(15,23,42,0.16)]";
    var head = document.createElement("div");
    head.className = "border-b border-slate-100 px-4 py-3 text-xs font-bold text-slate-500";
    head.textContent = sponsored ? "当前赞助站点" : "搜索结果";
    var list = document.createElement("div");
    list.className = "min-h-0 flex-1 overflow-y-auto p-2";
    if (!results.length) {
      var empty = document.createElement("div");
      empty.className = "px-4 py-6 text-center text-sm text-sub";
      empty.textContent = sponsored ? "当前暂无赞助站点" : "没有找到相关站点";
      list.appendChild(empty);
    } else {
      results.forEach(function (site) { list.appendChild(resultRow(site)); });
    }
    var foot = document.createElement("div");
    foot.className = "flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 bg-slate-50/80 p-2.5";
    var submit = document.createElement("a");
    submit.className = "rounded-lg px-3 py-2 text-xs font-bold text-brand no-underline hover:bg-brand/10";
    submit.href = "submit.html" + (query.trim() ? "?query=" + encodeURIComponent(query.trim()) : "");
    submit.textContent = "➕ 申请收录这个站";
    var random = document.createElement("button");
    random.type = "button";
    random.className = "cursor-pointer rounded-lg px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200";
    random.textContent = "🎲 随机抽一个";
    random.addEventListener("click", function () { openRandom(); closeSearch(); });
    foot.appendChild(submit);
    foot.appendChild(random);
    searchPanel.appendChild(head);
    searchPanel.appendChild(list);
    searchPanel.appendChild(foot);
    document.body.appendChild(searchPanel);
    positionSearch(anchor);
  }

  function bindSearch() {
    var form = document.getElementById("site-search");
    if (!form) return;
    var input = form.querySelector("input");
    var anchor = form.parentElement || form;
    var timer = 0;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      openSearch(anchor, input.value);
    });
    input.addEventListener("focus", function () {
      if (!input.value.trim()) openSearch(anchor, "");
    });
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { openSearch(anchor, input.value); }, 180);
    });
    var randomBtn = form.querySelector('button[title]');
    if (randomBtn) {
      randomBtn.addEventListener("click", function () { openRandom(); });
    }
    window.addEventListener("resize", function () { if (searchPanel) positionSearch(anchor); });
    window.addEventListener("scroll", function () { if (searchPanel) positionSearch(anchor); }, true);
    document.addEventListener("mousedown", function (event) {
      if (!searchPanel) return;
      if (searchPanel.contains(event.target) || form.contains(event.target)) return;
      closeSearch();
    });
  }

  function bindLoadMore() {
    var section = document.getElementById("all");
    if (!section || !SITES.length) return;
    var grid = section.querySelector('[style*="auto-fill"]');
    var button = Array.prototype.find.call(section.querySelectorAll("button"), function (node) {
      return node.textContent.indexOf("加载更多") >= 0;
    });
    if (!grid || !button) return;
    var shown = grid.querySelectorAll("a[data-site-id]").length;
    button.addEventListener("click", function () {
      var next = SITES.slice(shown, shown + 100);
      var html = next.map(function (site, index) {
        var position = shown + index + 1;
        var desc = String(site.description || "").replace(/\s+/g, " ").trim();
        var internal = !!desc;
        var href = internal ? detailPath(site.id) : visitUrl(site);
        var outbound = internal ? "" : ' target="_blank" rel="sponsored noopener noreferrer"';
        return '<a class="group relative flex flex-col gap-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-inherit no-underline transition-all duration-150 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_8px_20px_rgba(15,118,110,0.12)]" href="' +
          esc(href) + '"' + outbound + ' title="' + esc(desc) + '" data-site-id="' + site.id + '" data-votable="1" data-analytics-section="all" data-analytics-position="' + position + '">' +
          '<div class="flex items-center gap-1.5 "><p class="m-0 min-w-0 truncate text-sm font-bold">' + esc(site.name) + '</p><span data-slot="status" class="ml-auto shrink-0"></span></div>' +
          '<div data-slot="vote"></div><div data-slot="monitor"></div></a>';
      }).join("");
      var holder = document.createElement("div");
      holder.innerHTML = html;
      var fresh = Array.prototype.slice.call(holder.children);
      fresh.forEach(function (node) { grid.appendChild(node); });
      hydrate(grid);
      shown += next.length;
      var left = SITES.length - shown;
      if (left <= 0) button.parentElement.remove();
      else button.textContent = "加载更多（还有 " + left.toLocaleString("zh-CN") + " 个）";
    });
  }

  function bindExplain() {
    var button = Array.prototype.find.call(document.querySelectorAll("button"), function (node) {
      return node.textContent.trim() === "说明";
    });
    if (!button) return;
    button.addEventListener("click", function () {
      if (explainLayer) return;
      explainLayer = document.createElement("div");
      explainLayer.className = "fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4";
      explainLayer.innerHTML =
        '<div class="relative max-h-[85vh] w-full max-w-[560px] overflow-auto rounded-2xl bg-white p-7 text-left leading-relaxed text-slate-700">' +
        '<button type="button" data-close class="absolute right-4 top-4 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm text-slate-500 transition-colors hover:border-slate-400 hover:text-slate-700">关闭</button>' +
        '<h3 class="mb-5 mt-0 text-lg font-bold text-ink">中转站优缺点及利益说明</h3>' +
        '<p class="mb-2 flex items-center gap-2 text-sm font-bold text-ink"><span class="inline-block h-4 w-1 rounded-full bg-brand"></span>中转站存在的意义</p>' +
        '<ul class="mb-5 mt-0 list-none space-y-1.5 pl-3 text-sm"><li class="flex gap-2"><span class="text-brand">•</span>可以让你用上各种各样的模型，包括国外的顶尖模型。</li><li class="flex gap-2"><span class="text-brand">•</span>价格通常会更低，他们有特殊渠道和手段。</li></ul>' +
        '<p class="mb-2 flex items-center gap-2 text-sm font-bold text-ink"><span class="inline-block h-4 w-1 rounded-full bg-accent"></span>中转站的缺点</p>' +
        '<ul class="mb-5 mt-0 list-none space-y-1.5 pl-3 text-sm"><li class="flex gap-2"><span class="text-accent">•</span>隐私问题无法保证，公司慎用或选择大站。</li><li class="flex gap-2"><span class="text-accent">•</span>模型是有概率掺水且不稳定的。</li></ul>' +
        '<p class="mb-2 flex items-center gap-2 text-sm font-bold text-ink"><span class="inline-block h-4 w-1 rounded-full bg-slate-400"></span>建议与利益说明</p>' +
        '<p class="m-0 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed">中转站建议大家<strong class="text-ink">少充多次</strong>。本站仅作搜集展示，还请各位用户自行甄别。带“赞助”标识的站点在分区内优先展示，同类站点仍按综合分排序。</p></div>';
      explainLayer.addEventListener("click", function (event) {
        if (event.target === explainLayer || event.target.closest("[data-close]")) {
          explainLayer.remove();
          explainLayer = null;
        }
      });
      document.body.appendChild(explainLayer);
    });
  }

  function bindRegion() {
    var dialog = document.querySelector("dialog");
    if (!dialog || typeof dialog.showModal !== "function") return;
    dialog.addEventListener("cancel", function (event) { event.preventDefault(); });
    var until = Number(localStorage.getItem("zq-region-until") || 0);
    var seen = sessionStorage.getItem("zq-region-session") === "1";
    if (!seen && until < Date.now()) dialog.showModal();
    var leave = Array.prototype.find.call(dialog.querySelectorAll("button"), function (node) {
      return node.textContent.indexOf("离开本站") >= 0;
    });
    var accept = Array.prototype.find.call(dialog.querySelectorAll("button"), function (node) {
      return node.textContent.indexOf("我已阅读") >= 0;
    });
    var remember = dialog.querySelector('input[type="checkbox"]');
    if (leave) {
      leave.addEventListener("click", function () {
        if (history.length > 1) history.back();
        else location.href = "about:blank";
      });
    }
    if (accept) {
      accept.addEventListener("click", function () {
        sessionStorage.setItem("zq-region-session", "1");
        if (remember && remember.checked) {
          localStorage.setItem("zq-region-until", String(Date.now() + 30 * 86400000));
        }
        dialog.close();
      });
    }
  }

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    closeSearch();
    closeDetail();
    if (explainLayer) {
      explainLayer.remove();
      explainLayer = null;
    }
  });

  bindRegion();
  bindSearch();
  bindExplain();
  bindLoadMore();
  fillStats();
  fillOfficial();
  hydrate(document);
  bindLogoFallback(document);
})();
