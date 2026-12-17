/* ===================================================================
   pulse.deedee.tech 复刻 - 全站共享脚本
   Part 1: 本站附加（横批 + 底部弹层 + 收录表单）
   Part 2: 轻量交互（表格排序、筛选、复制、折叠）
           全部本地实现，不含统计、不请求原站接口
   =================================================================== */
(function () {
  "use strict";

  var BAR_TEXT = "简约api中转站导航";
  var BAR_URL = "https://www.veridrop.cn";
  var SHEET_KEY = "zq_veridrop_sheet";

  function rootPrefix() {
    var r = document.body ? document.body.getAttribute("data-root") : "";
    return r || "";
  }

  /* ================= 头顶横批 ================= */
  function insertBar() {
    if (document.getElementById("veridrop-bar")) return;

    var bar = document.createElement("div");
    bar.id = "veridrop-bar";
    var a = document.createElement("a");
    a.className = "veridrop-bar-link";
    a.href = BAR_URL;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = BAR_TEXT;
    bar.appendChild(a);

    var spacer = document.createElement("div");
    spacer.id = "veridrop-bar-spacer";
    spacer.setAttribute("aria-hidden", "true");

    var staticSpacer = document.getElementById("veridrop-bar-spacer-static");
    if (staticSpacer && staticSpacer.parentNode) {
      staticSpacer.parentNode.insertBefore(bar, staticSpacer);
      return;
    }
    document.body.insertBefore(bar, document.body.firstChild);
    if (bar.nextSibling) {
      document.body.insertBefore(spacer, bar.nextSibling);
    } else {
      document.body.appendChild(spacer);
    }

    function resize() {
      spacer.style.height = bar.getBoundingClientRect().height + "px";
    }
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", resize);
  }

  /* ================= 底部弹层 ================= */
  function sheetSeen() {
    try {
      return sessionStorage.getItem(SHEET_KEY) === "1" ||
             localStorage.getItem(SHEET_KEY) === "1";
    } catch (e) { return false; }
  }

  function markSeen(which) {
    try { window[which].setItem(SHEET_KEY, "1"); } catch (e) {}
  }

  function showSheet() {
    if (sheetSeen() || document.getElementById("veridrop-sheet")) return;

    var sheet = document.createElement("div");
    sheet.id = "veridrop-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");

    var mask = document.createElement("div");
    mask.className = "veridrop-sheet-mask";

    var panel = document.createElement("div");
    panel.className = "veridrop-sheet-panel";

    var title = document.createElement("div");
    title.className = "veridrop-sheet-title";
    title.textContent = BAR_TEXT;

    var link = document.createElement("a");
    link.className = "veridrop-sheet-link";
    link.href = BAR_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "www.veridrop.cn";

    var close = document.createElement("button");
    close.type = "button";
    close.className = "veridrop-sheet-close";
    close.textContent = "关闭";

    panel.appendChild(title);
    panel.appendChild(link);
    panel.appendChild(close);
    sheet.appendChild(mask);
    sheet.appendChild(panel);
    document.body.appendChild(sheet);
    markSeen("sessionStorage");

    function hide() {
      if (sheet.parentNode) sheet.parentNode.removeChild(sheet);
      markSeen("localStorage");
    }
    close.addEventListener("click", hide);
    mask.addEventListener("click", hide);
  }

  /* ================= 表格排序 ================= */
  function initTableSort() {
    var tables = document.querySelectorAll("table");
    for (var t = 0; t < tables.length; t++) {
      (function (table) {
        var ths = table.querySelectorAll("thead th");
        if (!ths.length) return;

        for (var i = 0; i < ths.length; i++) {
          (function (th, idx) {
            th.style.cursor = "pointer";
            th.title = "点击按此列排序";
            var dir = 0;
            th.addEventListener("click", function () {
              dir = dir === 1 ? -1 : 1;
              sortTable(table, idx, dir);
              for (var k = 0; k < ths.length; k++) {
                ths[k].removeAttribute("data-sort");
              }
              th.setAttribute("data-sort", dir > 0 ? "asc" : "desc");
            });
          })(ths[i], i);
        }
      })(tables[t]);
    }
  }

  function cellValue(tr, idx) {
    var cells = tr.children;
    if (idx >= cells.length) return "";
    var txt = (cells[idx].textContent || "").replace(/\s+/g, " ").trim();
    // 提取数字用于数值排序（支持 1,234.5 / 12% / ¥3.5 / 1.2x）
    var m = txt.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
    if (m) return { num: parseFloat(m[0]), raw: txt };
    return { num: null, raw: txt };
  }

  function sortTable(table, idx, dir) {
    var tbody = table.querySelector("tbody");
    if (!tbody) return;
    var rows = Array.prototype.slice.call(tbody.querySelectorAll("tr"));

    rows.sort(function (a, b) {
      var va = cellValue(a, idx), vb = cellValue(b, idx);
      if (va.num !== null && vb.num !== null) {
        return (va.num - vb.num) * dir;
      }
      return va.raw.localeCompare(vb.raw, "zh") * dir;
    });

    for (var i = 0; i < rows.length; i++) {
      tbody.appendChild(rows[i]);
    }
  }

  /* ================= 列表筛选 ================= */
  function initFilter() {
    var inputs = document.querySelectorAll("[data-filter-target]");
    for (var i = 0; i < inputs.length; i++) {
      (function (inp) {
        var sel = inp.getAttribute("data-filter-target");
        var container = document.querySelector(sel);
        if (!container) return;
        inp.addEventListener("input", function () {
          var q = String(inp.value || "").trim().toLowerCase();
          var items = container.querySelectorAll(
            "tr, li, .card, .site-item, article");
          var shown = 0;
          for (var k = 0; k < items.length; k++) {
            var el = items[k];
            if (el.parentNode && el.parentNode.tagName === "TBODY" && el.tagName === "TR") {
              // 只筛 tbody 里的行
            }
            var txt = (el.textContent || "").toLowerCase();
            var hit = !q || txt.indexOf(q) >= 0;
            el.style.display = hit ? "" : "none";
            if (hit) shown++;
          }
          var counter = document.querySelector("[data-filter-count]");
          if (counter) counter.textContent = shown;
        });
      })(inputs[i]);
    }
  }

  /* ================= 复制 ================= */
  function flash(el, text, ms) {
    var orig = el.textContent;
    el.textContent = text;
    window.setTimeout(function () { el.textContent = orig; }, ms || 1600);
  }

  function copyText(text, ok, fail) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(fail);
      return;
    }
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      ok();
    } catch (e) { fail(); }
  }

  function initCopy() {
    var els = document.querySelectorAll("[data-copy], .copy-btn, .jz-copy");
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        el.addEventListener("click", function (e) {
          e.preventDefault();
          var txt = el.getAttribute("data-copy") || el.getAttribute("data-code") || "";
          if (!txt) {
            var targetId = el.getAttribute("data-copy-target");
            var t = targetId ? document.getElementById(targetId) : null;
            if (t) txt = t.textContent || "";
          }
          if (!txt) {
            txt = location.href;
          }
          copyText(txt,
            function () { flash(el, "✓ 已复制"); },
            function () { window.prompt("复制以下内容：", txt); });
        });
      })(els[i]);
    }
  }

  /* ================= 折叠 ================= */
  function initToggle() {
    var els = document.querySelectorAll("[data-toggle]");
    for (var i = 0; i < els.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function (e) {
          e.preventDefault();
          var sel = btn.getAttribute("data-toggle");
          var target = document.querySelector(sel);
          if (!target) return;
          var hidden = target.style.display === "none" ||
                       target.hasAttribute("hidden");
          if (hidden) {
            target.style.display = "";
            target.removeAttribute("hidden");
          } else {
            target.style.display = "none";
            target.setAttribute("hidden", "");
          }
        });
      })(els[i]);
    }
  }

  /* ================= 收录表单 ================= */
  function collect(form) {
    var fields = {}, multi = {};
    var els = form.querySelectorAll("input, textarea, select");
    for (var i = 0; i < els.length; i++) {
      var el = els[i], n = el.getAttribute("name");
      if (!n) continue;
      if (el.type === "checkbox") {
        if (el.checked) { (multi[n] = multi[n] || []).push(el.value); }
        continue;
      }
      if (el.type === "radio") {
        if (el.checked) fields[n] = el.value;
        continue;
      }
      fields[n] = el.value;
    }
    Object.keys(multi).forEach(function (k) { fields[k] = multi[k].join("、"); });
    return fields;
  }

  function initMailForm(form) {
    var kind = form.getAttribute("data-mail") || "submit";
    var errEl = form.querySelector(".mf-error");
    var okEl = form.querySelector(".mf-ok");
    var btn = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (errEl) errEl.textContent = "";
      if (okEl) okEl.textContent = "";

      var f = collect(form);
      var need = ["name", "url", "contact"].filter(function (k) {
        return !f[k] || !String(f[k]).trim();
      });
      if (need.length) {
        if (errEl) errEl.textContent = "请填写：站点名称、站点网址、联系方式。";
        return;
      }
      if (f.hp_field) {
        if (okEl) okEl.textContent = "收录申请已发到邮箱。";
        form.reset();
        return;
      }

      if (btn) btn.disabled = true;
      fetch(rootPrefix() + "api/mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: kind, fields: f })
      })
        .then(function (r) {
          if (!r.ok) throw new Error("bad");
          return r.json();
        })
        .then(function () {
          if (okEl) okEl.textContent = "收录申请已发到邮箱，我们会查看。";
          form.reset();
        })
        .catch(function () {
          if (errEl) {
            errEl.innerHTML = '发送失败。请用 <code>python server.py</code> 打开本站后再试，' +
              '或直接发邮件到 <a href="mailto:2201219073@qq.com">2201219073@qq.com</a>。';
          }
        })
        .then(function () { if (btn) btn.disabled = false; });
    });
  }

  /* ================= 初始化 ================= */
  function insertUmami() {
    if (document.querySelector('script[data-website-id="40b54b6b-9c62-440d-97ab-0029c68553e5"]')) return;
    var s = document.createElement("script");
    s.defer = true;
    s.src = "https://un.howtoken.tech/script.js";
    s.setAttribute("data-website-id", "40b54b6b-9c62-440d-97ab-0029c68553e5");
    (document.head || document.documentElement).appendChild(s);
  }

  function init() {
    insertUmami();
    insertBar();
    window.setTimeout(showSheet, 800);

    initTableSort();
    initFilter();
    initCopy();
    initToggle();

    var forms = document.querySelectorAll("form[data-mail]");
    for (var i = 0; i < forms.length; i++) initMailForm(forms[i]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
