(function () {
  var root = document.documentElement.getAttribute("data-root") || "";
  function abs(path) {
    return root + String(path || "").replace(/^\//, "");
  }
  function onReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function num(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  function fmt(value, suffix) {
    if (value === null || value === undefined || value === "") return "-";
    var n = Number(value);
    if (!Number.isFinite(n)) return "-";
    return n.toLocaleString("zh-CN") + (suffix || "");
  }
  function data() {
    return window.ZQ || null;
  }
  function siteById(id) {
    var z = data();
    if (!z) return null;
    id = String(id);
    for (var i = 0; i < z.sites.length; i++) {
      if (String(z.sites[i].id) === id) return z.sites[i];
    }
    return null;
  }
  function labelOf(site) {
    if (site.section_name || site.subcategory_name) {
      var direct = [site.section_name, site.subcategory_name].filter(Boolean).join(" · ");
      if (direct) return direct;
    }
    var z = data();
    var row = z && z.labels ? z.labels[String(site.subcategory_id)] : null;
    if (!row) return "未分类";
    return [row.section, row.subcategory].filter(Boolean).join(" · ") || "未分类";
  }
  function logoHtml(site, cls) {
    var logo = site.logo || "";
    if (/^https?:\/\//i.test(logo) || /^assets\//.test(logo) || /^\.\.\/|^[a-z0-9]/.test(logo) && /\.(png|jpe?g|gif|webp|svg|ico)$/i.test(logo)) {
      var src = /^https?:\/\//i.test(logo) ? logo : abs(logo);
      return '<img src="' + esc(src) + '" alt="" class="' + cls + '" referrerpolicy="no-referrer"/>';
    }
    return esc(logo || "?");
  }

  function setupNotice() {
    var path = location.pathname.replace(/\\/g, "/");
    if (/\/(admin|dashboard|api|go|disclaimer)(\/|$)/.test(path)) return;
    var dialog = document.querySelector('dialog[aria-labelledby="region-notice-title"]');
    if (!dialog || dialog.dataset.bound) return;
    dialog.dataset.bound = "1";
    var key = "zq_region_notice_2026_09_12";
    try {
      var until = Number(localStorage.getItem(key));
      if (until > Date.now() && until <= Date.now() + 2592000000) return;
    } catch (err) {}
    var box = dialog.querySelector('input[type="checkbox"]');
    dialog.addEventListener("cancel", function (event) { event.preventDefault(); });
    dialog.querySelectorAll("button").forEach(function (button) {
      var text = (button.textContent || "").trim();
      if (text === "离开本站") {
        button.addEventListener("click", function () { location.replace("about:blank"); });
      } else if (text === "我已阅读并了解") {
        button.addEventListener("click", function () {
          if (box && box.checked) {
            try { localStorage.setItem(key, String(Date.now() + 2592000000)); } catch (err) {}
          }
          if (dialog.open) dialog.close();
        });
      }
    });
    try { dialog.showModal(); document.body.style.overflow = "hidden"; } catch (err) {}
    dialog.addEventListener("close", function () { document.body.style.overflow = ""; });
  }

  function setupExplain() {
    var modal = document.getElementById("explain-modal");
    if (!modal) return;
    function close() { modal.hidden = true; }
    document.querySelectorAll("button").forEach(function (button) {
      if ((button.textContent || "").trim() === "说明") {
        button.addEventListener("click", function () { modal.hidden = false; });
      }
    });
    modal.addEventListener("click", function (event) {
      if (event.target === modal) close();
    });
    modal.querySelectorAll("[data-explain-close]").forEach(function (button) {
      button.addEventListener("click", close);
    });
  }

  function paintStats() {
    var z = data();
    if (!z || !z.global) return;
    var g = z.global;
    function setText(sel, text) {
      var node = document.querySelector(sel);
      if (node) node.textContent = text;
    }
    function pair(name, primary, alternate) {
      var node = document.querySelector('[data-stat="' + name + '"]');
      if (!node) return;
      node.textContent = primary;
      node.dataset.primary = primary;
      node.dataset.alternate = alternate;
      if (node.dataset.switchReady) return;
      node.dataset.switchReady = "1";
      node.tabIndex = 0;
      node.title = "悬停查看总量";
      node.classList.add("rounded-md", "px-1", "transition-all", "duration-200", "hover:bg-slate-100", "hover:text-brand", "focus:bg-slate-100", "focus:text-brand", "focus:outline-none");
      node.addEventListener("mouseenter", function () { node.textContent = node.dataset.alternate; });
      node.addEventListener("mouseleave", function () { node.textContent = node.dataset.primary; });
      node.addEventListener("focus", function () { node.textContent = node.dataset.alternate; });
      node.addEventListener("blur", function () { node.textContent = node.dataset.primary; });
    }
    pair("uv", "今日访问: " + num(g.todayUv).toLocaleString("zh-CN"), "总访问: " + num(g.totalUv).toLocaleString("zh-CN"));
    pair("clicks", "有效跳转: " + num(g.todayClicks).toLocaleString("zh-CN"), "总跳转: " + num(g.totalClicks).toLocaleString("zh-CN"));
    setText('[data-stat="online"]', "在线网站: " + g.online);
    setText('[data-stat="checks"]', "检查: " + num(g.totalChecks).toLocaleString("zh-CN"));
    var uptimes = Object.keys(z.status || {}).map(function (key) { return z.status[key]; }).filter(function (row) {
      return row && row.uptime !== null;
    }).map(function (row) { return Number(row.uptime); }).filter(function (value) { return Number.isFinite(value); });
    if (uptimes.length) {
      var avg = uptimes.reduce(function (sum, value) { return sum + value; }, 0) / uptimes.length;
      setText('[data-stat="uptime"]', "可用率: " + avg.toFixed(2) + "%");
    }
    var votes = document.querySelector('[data-stat="votes"]');
    if (votes) {
      var total = votes.querySelector("[data-votes-total]");
      var up = votes.querySelector("[data-votes-up]");
      var down = votes.querySelector("[data-votes-down]");
      if (total) total.textContent = "投票: " + num(g.totalVotes).toLocaleString("zh-CN");
      if (up) up.textContent = "👍 " + num(g.totalUp).toLocaleString("zh-CN");
      if (down) down.textContent = "👎 " + num(g.totalDown).toLocaleString("zh-CN");
    }
    var bar = document.getElementById("official-status");
    var names = {
      openai: ["OpenAI", "https://status.openai.com/"],
      anthropic: ["Claude", "https://status.claude.com/"],
      gemini: ["Gemini", "https://aistudio.google.com/status"],
      moonshot: ["Kimi", "https://status.moonshot.cn/"],
      xai: ["xAI/Grok", "https://status.x.ai/"],
      deepseek: ["DeepSeek", "https://status.deepseek.com/"]
    };
    if (bar && z.official && z.official.length) {
      bar.classList.remove("hidden");
      bar.classList.add("flex");
      bar.innerHTML = z.official.map(function (row) {
        var meta = names[row.provider] || [row.provider, ""];
        var dot = row.status === "degraded" ? "bg-amber-400" : row.online ? "bg-emerald-500" : "bg-red-500";
        var note = row.status === "degraded" ? '<span class="text-amber-600">（降级）</span>' : row.online ? "" : '<span class="text-red-600">（异常）</span>';
        var inner = '<span class="inline-block h-2 w-2 shrink-0 rounded-full ' + dot + '"></span>' + esc(meta[0]) + note;
        if (meta[1]) {
          return '<a href="' + esc(meta[1]) + '" target="_blank" rel="noopener noreferrer" title="查看 ' + esc(meta[0]) + ' 官方状态页" class="inline-flex items-center gap-1.5 text-sub no-underline hover:text-brand">' + inner + "</a>";
        }
        return '<span class="inline-flex items-center gap-1.5">' + inner + "</span>";
      }).join("");
    }
  }

  function paintCard(anchor) {
    var z = data();
    if (!z) return;
    var id = anchor.getAttribute("data-site-id");
    var status = z.status ? z.status[id] : null;
    var slotStatus = anchor.querySelector('[data-slot="status"]');
    if (slotStatus) {
      if (!status) {
        slotStatus.innerHTML = '<span class="inline-flex items-center gap-1 rounded-full bg-slate-400/15 px-2 py-1 text-[11px] text-slate-500">○ 无监控</span>';
      } else if (status.online) {
        slotStatus.innerHTML = '<span class="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-600">● 在线</span>';
      } else {
        slotStatus.innerHTML = '<span class="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-1 text-[11px] font-semibold text-red-600">○ 离线</span>';
      }
    }
    var voteSlot = anchor.querySelector('[data-slot="vote"]');
    if (voteSlot && anchor.getAttribute("data-votable") === "1") {
      var vote = (z.votes && z.votes[id]) || { up: 0, down: 0 };
      var net = num(vote.up) - num(vote.down);
      var netClass = net > 0 ? "text-emerald-600" : net < 0 ? "text-red-600" : "text-slate-500";
      voteSlot.innerHTML = '<div class="flex items-center gap-2 flex-wrap" data-vote-root>' +
        '<button type="button" data-vote="up" class="cursor-pointer rounded-[10px] border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-700">👍 ' + num(vote.up) + '</button>' +
        '<button type="button" data-vote="down" class="cursor-pointer rounded-[10px] border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-700">👎 ' + num(vote.down) + '</button>' +
        '<span class="text-xs font-bold ' + netClass + '">' + (net > 0 ? "+" : "") + net + "</span></div>";
      voteSlot.querySelectorAll("button").forEach(function (button) {
        button.addEventListener("click", function (event) {
          event.preventDefault();
          event.stopPropagation();
        });
      });
    }
    var monitor = anchor.querySelector('[data-slot="monitor"]');
    if (monitor && !monitor.dataset.ready) {
      if (!status) return;
      monitor.dataset.ready = "1";
      var uptime = status.uptime == null ? "-" : status.uptime;
      var avg = status.avgMs == null ? "-" : status.avgMs;
      var latest = status.ms == null ? "-" : status.ms;
      monitor.innerHTML = '<button type="button" data-toggle class="mt-1 inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-[10px] border-0 bg-brand/10 px-2.5 py-1.5 text-xs font-bold text-brand">📊 监控详情</button>' +
        '<div data-panel class="mt-2 hidden rounded-[10px] border border-slate-200 bg-slate-50 p-2.5">' +
        '<div class="flex gap-2">' +
        '<div class="flex-1 rounded-lg border border-slate-200 bg-white p-1.5 text-center"><div class="text-sm font-bold">' + esc(uptime) + '%</div><div class="text-[11px] text-slate-500">7天可用率</div></div>' +
        '<div class="flex-1 rounded-lg border border-slate-200 bg-white p-1.5 text-center"><div class="text-sm font-bold">' + esc(avg) + 'ms</div><div class="text-[11px] text-slate-500">平均响应</div></div>' +
        '<div class="flex-1 rounded-lg border border-slate-200 bg-white p-1.5 text-center"><div class="text-sm font-bold">' + esc(latest) + 'ms</div><div class="text-[11px] text-slate-500">最新响应</div></div>' +
        '</div><div data-timeline class="mt-2 flex h-3 gap-px"><span class="text-[11px] text-slate-400">展开后加载…</span></div></div>';
      var toggle = monitor.querySelector("[data-toggle]");
      var panel = monitor.querySelector("[data-panel]");
      toggle.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        panel.classList.toggle("hidden");
      });
    }
  }

  function paintAllCards() {
    document.querySelectorAll("a[data-site-id]").forEach(paintCard);
  }

  function compactCard(site, position) {
    var promoted = Number(site.is_promoted) === 1;
    var badge = promoted ? '<span class="absolute right-0 top-0 rounded-bl-lg bg-amber-500 px-2 py-1 text-[10px] font-bold leading-none text-white">赞助</span>' : "";
    var pad = promoted ? " pr-11" : "";
    return '<a class="group relative flex flex-col gap-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-inherit no-underline transition-all duration-150 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_8px_20px_rgba(15,118,110,0.12)]" href="' + esc(site.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(site.description || "") + '" data-site-id="' + esc(site.id) + '" data-votable="1" data-analytics-section="all" data-analytics-position="' + position + '">' +
      badge +
      '<div class="flex items-center gap-1.5' + pad + '"><p class="m-0 min-w-0 truncate text-sm font-bold">' + esc(site.name) + '</p><span data-slot="status" class="ml-auto shrink-0"></span></div>' +
      '<div data-slot="vote"></div><div data-slot="monitor"></div></a>';
  }

  function setupLoadMore() {
    var z = data();
    var grid = document.getElementById("all-grid");
    if (!z || !grid) return;
    var button = null;
    document.querySelectorAll("button").forEach(function (node) {
      if ((node.textContent || "").indexOf("加载更多") !== -1) button = node;
    });
    if (!button) return;
    function shown() {
      return grid.querySelectorAll("a[data-site-id]").length;
    }
    function refreshLabel() {
      var left = z.sites.length - shown();
      if (left <= 0) {
        button.hidden = true;
        return;
      }
      button.hidden = false;
      button.textContent = "加载更多（还有 " + left.toLocaleString("zh-CN") + " 个）";
    }
    button.addEventListener("click", function () {
      var start = shown();
      var next = z.sites.slice(start, start + 100);
      next.forEach(function (site, index) {
        grid.insertAdjacentHTML("beforeend", compactCard(site, start + index + 1));
      });
      paintAllCards();
      refreshLabel();
    });
    refreshLabel();
  }

  function queryEnough(value) {
    var text = (value || "").trim();
    return /[\u3400-\u9fff]/u.test(text) || text.length >= 2;
  }
  function matchSites(q) {
    var z = data();
    if (!z) return [];
    var needle = q.trim().toLowerCase();
    var pool = (z.sites || []).concat(z.featured || []);
    var seen = {};
    var named = [];
    var rest = [];
    pool.forEach(function (site) {
      var key = String(site.id);
      if (seen[key]) return;
      var name = String(site.name || "").toLowerCase();
      var domain = String(site.domain || "").toLowerCase();
      var blob = [site.name, site.domain, site.url, site.description, site.tag].join("\n").toLowerCase();
      if (blob.indexOf(needle) === -1) return;
      seen[key] = 1;
      if (name.indexOf(needle) !== -1 || domain.indexOf(needle) !== -1) named.push(site);
      else rest.push(site);
    });
    return named.concat(rest).slice(0, 60);
  }
  function resultCard(site) {
    var z = data();
    var status = z.status ? z.status[String(site.id)] : null;
    var vote = (z.votes && z.votes[String(site.id)]) || { up: 0, down: 0 };
    var onlineText, onlineClass;
    if (!status) { onlineText = "无监控"; onlineClass = "text-slate-500"; }
    else if (status.online) { onlineText = "在线"; onlineClass = "text-emerald-600"; }
    else { onlineText = "离线"; onlineClass = "text-red-600"; }
    var net = num(vote.up) - num(vote.down);
    var netClass = net >= 0 ? "text-emerald-600" : "text-red-600";
    return '<article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-md"><div class="flex items-start gap-3"><div class="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand/15 to-accent/15 text-xl font-bold text-brand">' +
      logoHtml(site, "h-full w-full object-cover") +
      '</div><div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><h2 class="m-0 truncate text-lg font-bold text-ink">' + esc(site.name) + '</h2></div><p class="m-0 mt-1 truncate text-sm text-brand">' + esc(site.domain || site.url) + '</p><p class="m-0 mt-1 text-xs text-slate-500">' + esc(labelOf(site)) + '</p></div></div>' +
      '<div class="mt-4 grid grid-cols-4 gap-2 text-center text-xs"><div class="rounded-lg bg-slate-50 px-2 py-2"><strong class="' + onlineClass + '">' + onlineText + '</strong><div class="mt-0.5 text-slate-400">当前状态</div></div>' +
      '<div class="rounded-lg bg-slate-50 px-2 py-2"><strong class="text-ink">' + esc(fmt(status ? status.uptime : null, "%")) + '</strong><div class="mt-0.5 text-slate-400">7天可用率</div></div>' +
      '<div class="rounded-lg bg-slate-50 px-2 py-2"><strong class="' + netClass + '">👍 ' + net + '</strong><div class="mt-0.5 text-slate-400">评价净值</div></div>' +
      '<div class="rounded-lg bg-slate-50 px-2 py-2"><strong class="text-ink">' + esc(fmt(status ? status.avgMs : null, "ms")) + '</strong><div class="mt-0.5 text-slate-400">平均响应</div></div></div>' +
      '<p class="mt-4 whitespace-pre-line text-sm leading-6 text-sub">' + esc(site.description || "") + '</p>' +
      '<div class="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3"><span class="text-xs text-slate-400">👍 ' + num(vote.up) + ' · 👎 ' + num(vote.down) + '</span>' +
      '<a href="' + esc(site.url) + '" target="_blank" rel="noopener noreferrer" class="rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white no-underline hover:bg-teal-700">访问站点 →</a></div></article>';
  }
  function renderSearch(q) {
    var mount = document.getElementById("search-mount");
    if (!mount) return;
    q = (q || "").trim();
    if (!queryEnough(q)) {
      mount.outerHTML = '<div id="search-mount" class="mt-16 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-sub">输入站点名称、域名或关键词，搜索全部已收录站点。</div>';
      return;
    }
    var rows = matchSites(q);
    var html = '<div id="search-mount"><div class="mt-8 flex items-center justify-between gap-3"><p class="m-0 text-sm text-sub">找到 <strong class="text-ink">' + rows.length + '</strong> 个与“' + esc(q) + '”相关的站点</p><a class="text-xs font-semibold text-brand" href="' + esc(abs("submit/index.html")) + '">申请收录站点</a></div><div class="mt-4 grid gap-4">' +
      rows.map(resultCard).join("") + "</div></div>";
    mount.outerHTML = html;
  }
  function currentQuery() {
    return new URLSearchParams(location.search).get("q") || "";
  }
  function goSearch(q) {
    var target = abs("search/index.html");
    if (document.getElementById("search-mount")) {
      var next = target + "?q=" + encodeURIComponent(q);
      history.pushState(null, "", next);
      renderSearch(q);
      return;
    }
    location.href = target + "?q=" + encodeURIComponent(q);
  }
  function setupSearchForms() {
    document.querySelectorAll("form").forEach(function (form) {
      var input = form.querySelector('input[aria-label="搜模型、价格、倍率或站点"]');
      if (!input) return;
      if (document.getElementById("search-mount")) {
        var initial = currentQuery();
        if (initial) input.value = initial;
      }
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        goSearch(input.value || "");
      });
    });
    if (document.getElementById("search-mount")) renderSearch(currentQuery());
    window.addEventListener("popstate", function () {
      if (!document.getElementById("search-mount")) return;
      var input = document.querySelector('input[aria-label="搜模型、价格、倍率或站点"]');
      var q = currentQuery();
      if (input) input.value = q;
      renderSearch(q);
    });
  }
  function mailNote(form, text, isErr) {
    var note = form.querySelector(".mail-note");
    if (!note) return;
    note.textContent = text;
    note.classList.toggle("is-err", !!isErr);
  }
  function syncMailDrop(drop) {
    var picked = [];
    drop.querySelectorAll(".mail-drop-menu input:checked").forEach(function (el) { picked.push(el.value); });
    var hidden = drop.querySelector("input[type=hidden]");
    var btn = drop.querySelector(".mail-drop-btn");
    if (hidden) hidden.value = picked.join("、");
    if (btn) {
      btn.textContent = picked.length ? picked.join("、") : "请选择";
      btn.classList.toggle("is-empty", !picked.length);
    }
  }
  function setupMail() {
    document.querySelectorAll(".mail-drop").forEach(function (drop) {
      var btn = drop.querySelector(".mail-drop-btn");
      var menu = drop.querySelector(".mail-drop-menu");
      if (!btn || !menu) return;
      btn.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        var open = drop.classList.contains("is-open");
        document.querySelectorAll(".mail-drop.is-open").forEach(function (node) { node.classList.remove("is-open"); });
        if (!open) drop.classList.add("is-open");
      });
      menu.addEventListener("change", function () { syncMailDrop(drop); });
      syncMailDrop(drop);
    });
    document.addEventListener("click", function (event) {
      if (event.target.closest && event.target.closest(".mail-drop")) return;
      document.querySelectorAll(".mail-drop.is-open").forEach(function (node) { node.classList.remove("is-open"); });
    });
    document.querySelectorAll("form[data-mail]").forEach(function (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var kind = form.getAttribute("data-mail");
        var button = form.querySelector("button[type=submit]");
        var fields = {};
        new FormData(form).forEach(function (value, key) { fields[key] = String(value).trim(); });
        if (fields.hp_field) {
          mailNote(form, "收录申请已发到邮箱。", false);
          form.reset();
          return;
        }
        if (button) button.disabled = true;
        mailNote(form, "正在发送…", false);
        var mailUrl = root + "api/mail";
        if (/(^|\.)priceai\.top$/i.test(location.hostname)) {
          mailUrl = "https://www.zuiquanapi.cc/api/mail";
        }
        fetch(mailUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: kind, fields: fields })
        }).then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            if (!res.ok || !body.ok) throw new Error(body.error || "发送失败");
            mailNote(form, "收录申请已发到邮箱，我们会查看。", false);
            form.reset();
            form.querySelectorAll(".mail-drop").forEach(syncMailDrop);
          });
        }).catch(function (err) {
          var msg = err && err.message ? err.message : "发送失败";
          if (msg === "Failed to fetch" || msg === "Load failed") {
            msg = "没发出去。请用 python server.py 打开本站后再提交，或直接发邮件到 2201219073@qq.com。";
          }
          mailNote(form, msg, true);
        }).then(function () {
          if (button) button.disabled = false;
        });
      });
    });
  }
  function mountPromo() {
    if (!document.getElementById("veridrop-bar")) {
      var bar = document.createElement("a");
      bar.id = "veridrop-bar";
      bar.href = "https://www.veridrop.cn";
      bar.target = "_blank";
      bar.rel = "noopener noreferrer";
      bar.innerHTML = "<span>简约api中转站导航</span><span class=\"veridrop-url\">https://www.veridrop.cn</span>";
      document.body.insertBefore(bar, document.body.firstChild);
      var spacer = document.createElement("div");
      spacer.id = "veridrop-bar-spacer";
      spacer.setAttribute("aria-hidden", "true");
      bar.insertAdjacentElement("afterend", spacer);
      var fitBar = function () { spacer.style.height = bar.offsetHeight + "px"; };
      fitBar();
      window.addEventListener("resize", fitBar);
    }
    if (document.getElementById("veridrop-sheet")) return;
    var sheetKey = "zq_veridrop_sheet";
    try {
      if (localStorage.getItem(sheetKey) || sessionStorage.getItem(sheetKey)) return;
    } catch (err) {}
    var sheet = document.createElement("div");
    sheet.id = "veridrop-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "简约api中转站导航");
    sheet.innerHTML = "<button type=\"button\" class=\"veridrop-backdrop\" data-veridrop-close aria-label=\"关闭\"></button><div class=\"veridrop-panel\"><a href=\"https://www.veridrop.cn\" target=\"_blank\" rel=\"noopener noreferrer\"><span>简约api中转站导航</span><span class=\"veridrop-url\">https://www.veridrop.cn</span></a><button type=\"button\" class=\"veridrop-close\" data-veridrop-close>关闭</button></div>";
    document.body.appendChild(sheet);
    try { sessionStorage.setItem(sheetKey, "1"); } catch (err) {}
    sheet.querySelectorAll("[data-veridrop-close]").forEach(function (button) {
      button.addEventListener("click", function () {
        try { localStorage.setItem(sheetKey, "1"); } catch (err) {}
        sheet.remove();
      });
    });
  }
  function setupRandom() {
    document.querySelectorAll("button").forEach(function (button) {
      var title = button.getAttribute("title") || "";
      var text = button.textContent || "";
      if (title.indexOf("随机") === -1 && text.indexOf("随机") === -1) return;
      button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        var z = data();
        if (!z || !z.sites.length) return;
        var site = z.sites[Math.floor(Math.random() * z.sites.length)];
        if (site.url) window.open(site.url, "_blank", "noopener");
      });
    });
  }

  onReady(function () {
    mountPromo();
    setupNotice();
    setupExplain();
    paintStats();
    paintAllCards();
    setupLoadMore();
    setupSearchForms();
    setupRandom();
    setupMail();
  });
})();
