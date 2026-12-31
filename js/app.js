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
    setText('[data-stat="uv"]', "服务域名: 3,989");
    setText('[data-stat="clicks"]', "目录更新: 2026-12-31");
    setText('[data-stat="online"]', "上次记录在线: " + g.online);
    setText('[data-stat="checks"]', "历史检查: " + num(g.totalChecks).toLocaleString("zh-CN"));
    var uptimes = Object.keys(z.status || {}).map(function (key) { return z.status[key]; }).filter(function (row) {
      return row && row.uptime !== null;
    }).map(function (row) { return Number(row.uptime); }).filter(function (value) { return Number.isFinite(value); });
    if (uptimes.length) {
      var avg = uptimes.reduce(function (sum, value) { return sum + value; }, 0) / uptimes.length;
      setText('[data-stat="uptime"]', "历史可用率: " + avg.toFixed(2) + "%");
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
    var icon = site.listIcon ? '<img src="' + esc(abs(site.listIcon)) + '" alt="" width="20" height="20" loading="lazy" decoding="async" style="flex:none;object-fit:contain;border-radius:5px;background:white" onerror="this.remove()">' : "";
    var promoted = Number(site.is_promoted) === 1;
    var badge = promoted ? '<span class="absolute right-0 top-0 rounded-bl-lg bg-amber-500 px-2 py-1 text-[10px] font-bold leading-none text-white">赞助</span>' : "";
    var pad = promoted ? " pr-11" : "";
    return '<a class="group relative flex flex-col gap-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-inherit no-underline transition-all duration-150 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_8px_20px_rgba(15,118,110,0.12)]" href="' + esc(site.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(site.description || "") + '" data-site-id="' + esc(site.id) + '" data-votable="1" data-analytics-section="all" data-analytics-position="' + position + '">' +
      badge +
      '<div class="flex items-center gap-1.5' + pad + '">' + icon + '<p class="m-0 min-w-0 truncate text-sm font-bold">' + esc(site.name) + '</p><span data-slot="status" class="ml-auto shrink-0"></span></div>' +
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
    // A pre-rendered card can also appear in the featured list. Track identities,
    // not DOM offsets: filtering or moving a card must not consume the next item.
    var domains = new Set(), ids = new Set();
    function host(value) {
      try { return new URL(value, location.href).hostname.toLowerCase().replace(/^www[.]/, ""); }
      catch (err) { return ""; }
    }
    function identity(site) { return (site.domain || "").trim().toLowerCase().replace(/^www[.]/, "").replace(/[.]$/, "") || host(site.url); }
    var known = new Map();
    z.sites.concat(z.featured || []).forEach(function (s) { known.set(String(s.id), identity(s)); });
    grid.querySelectorAll("a[data-site-id]").forEach(function (a) {
      ids.add(a.getAttribute("data-site-id")); domains.add(known.get(a.getAttribute("data-site-id")) || host(a.href));
    });
    var queue = z.sites.filter(function (site) {
      var id = String(site.id), h = identity(site);
      if (!h || ids.has(id) || domains.has(h)) return false;
      ids.add(id); domains.add(h); return true;
    });
    var cursor = 0;
    function refreshLabel() {
      var left = queue.length - cursor;
      button.hidden = left <= 0;
      button.textContent = "加载更多（还有 " + left.toLocaleString("zh-CN") + " 个）";
    }
    button.addEventListener("click", function () {
      var next = queue.slice(cursor, cursor + 100);
      var start = grid.querySelectorAll("a[data-site-id]").length;
      next.forEach(function (site, index) {
        grid.insertAdjacentHTML("beforeend", compactCard(site, start + index + 1));
        paintCard(grid.lastElementChild);
      });
      cursor += next.length;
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
  var detailIds = new Set("100,1001,1002,1003,1007,1009,1010,1011,1012,1014,1016,1017,1019,102,1020,1023,1025,1026,1027,1028,1029,1030,1031,1032,1035,1037,1038,1039,104,1040,1041,1042,1044,1045,1047,1048,105,1051,1052,1053,1055,1056,1057,1058,1062,1063,1064,1065,1066,1067,107,1071,1075,1076,1077,1078,108,1080,1087,109,1091,1093,1095,1096,1097,1099,110,1100,1101,1102,1103,1109,111,1110,1113,1115,1117,1118,1119,1124,1126,1127,1128,1129,1131,1134,1135,1136,1137,1138,1139,1140,1141,1143,1144,1146,1147,1149,1150,1151,1157,1159,1161,1163,1164,1167,1168,1170,1171,1172,1174,1176,1177,1178,1179,1180,1181,1182,1185,1187,1190,1192,1194,1196,1197,1199,12,1203,1206,1207,1208,1209,1210,1211,1212,1213,1216,1218,1219,1221,1222,1223,1224,1225,1226,1227,1228,1229,1230,1231,1232,1233,1236,1237,1239,1240,1242,1243,1244,1246,1247,1257,1259,1260,1261,1262,1266,1273,1277,1278,1284,1286,1288,1289,1290,1291,1293,1294,1296,1297,1298,1299,13,1300,1301,1306,1307,1308,1310,1312,1313,1314,1315,1316,1317,1325,1328,1329,1332,1334,1340,1342,1345,1346,1349,1352,1354,1355,1357,1358,1360,1369,1370,1371,1372,1373,1374,1379,1380,1381,1382,1384,1385,1386,1387,1389,1390,1393,1394,1395,1396,1398,1399,14,1400,1401,1402,1403,1404,1405,1406,1407,1408,1409,1410,1411,1413,1414,1415,1416,1417,1418,1420,1421,1422,1423,1424,1425,1426,1427,1428,1429,1431,1432,1433,1434,1436,1437,1438,1439,1440,1441,1442,1443,1444,1445,1447,1448,1450,1451,1452,1453,1454,1455,1456,1457,1458,1460,1461,1462,1464,1465,1466,1467,1468,1469,1470,1471,1472,1474,1475,1476,1477,1479,1480,1486,1487,1488,1489,1490,1491,1492,1493,1494,1495,1496,1497,1498,1499,15,1501,1502,1503,1504,1505,1507,1509,1510,1512,1514,1515,1516,1519,1522,1523,1524,1525,1526,1528,1529,1531,1532,1535,1536,1537,1538,1540,1541,1542,1543,1545,1546,1547,1548,1549,1551,1553,1555,1556,1557,1558,1559,1561,1562,1563,1564,1565,1566,1567,1568,1569,1570,1571,1572,1573,1574,1575,1578,1579,1580,1581,1583,1584,1585,1586,1587,1589,1590,1591,1592,1593,1595,1596,1597,1598,1599,1601,1602,1603,1604,1605,1606,1607,1608,1609,1611,1612,1613,1614,1615,1616,1617,1618,1619,1620,1621,1622,1623,1624,1625,1626,1627,1628,1629,1630,1631,1632,1633,1634,1635,1636,1637,1638,1639,1640,1641,1642,1643,1644,1645,1646,1647,1648,1649,1650,1651,1652,1653,1656,1657,1658,1659,1660,1661,1662,1663,1664,1667,1670,1671,1672,1673,1674,1675,1676,1677,1679,1680,1681,1682,1684,1685,1686,1688,1690,1691,1693,1694,1695,1696,1697,1698,1702,1704,1705,1706,1708,1709,1710,1713,1714,1715,1716,1717,1718,1719,1720,18,1824,1825,1826,1827,1828,1829,1830,1833,1834,1835,1836,1838,1839,1840,1841,1843,1844,1845,1846,1847,1848,1849,1850,1851,1852,1853,1854,1856,1857,1858,1860,1861,1862,1863,1864,1865,1866,1867,1868,1869,1870,1871,1872,1873,1875,1878,1879,1880,1881,1882,1884,1885,1886,1887,19,191,192,193,196,197,198,20,200,201,2077,21,218,22,228,23,24,243,25,258,26,260,272,274,275,286,287,288,29,291,293,295,296,298,30,300,303,304,306,308,310,312,313,316,317,318,32,320,321,322,323,325,326,327,328,33,330,332,334,335,336,337,338,34,340,341,342,345,347,348,350,351,352,354,355,356,359,36,362,364,365,366,367,37,371,374,376,377,379,38,380,382,383,384,385,386,387,39,391,392,393,394,396,399,4,40,403,408,41,410,411,413,414,416,417,418,420,424,426,428,432,435,436,437,438,44,440,442,443,444,446,447,449,45,450,452,453,454,456,459,46,460,461,462,4658,4659,4660,4661,4663,4665,4667,467,4671,4672,4673,4674,4677,4679,4680,4681,4682,469,470,471,472,473,476,477,479,48,480,481,482,483,485,486,488,489,490,494,495,496,497,5,50,501,503,504,506,507,508,509,51,510,513,514,515,516,519,52,520,521,522,524,526,527,529,53,532,533,535,536,537,538,539,540,541,544,546,547,548,55,550,551,553,554,555,556,558,56,562,563,564,568,569,570,574,576,580,581,582,583,586,587,588,591,592,593,594,595,596,599,6,60,600,601,602,604,605,606,607,608,61,612,614,615,616,620,622,624,625,627,628,63,630,631,633,635,636,637,639,64,640,641,642,644,645,646,647,65,650,651,658,660,661,662,663,664,665,671,673,674,675,677,68,682,683,688,689,69,691,692,695,696,698,699,7,70,702,703,704,705,706,707,708,71,711,715,716,717,718,72,722,724,725,726,728,729,73,731,732,734,736,738,739,741,743,745,746,747,751,752,755,756,759,76,761,762,763,764,765,766,767,768,770,771,772,775,776,777,778,78,780,781,782,783,784,785,786,787,788,79,790,791,792,793,795,796,797,80,801,803,804,806,807,809,81,810,812,818,819,823,825,826,827,828,83,830,831,835,836,838,84,840,841,842,844,847,849,850,851,852,853,854,855,857,858,859,86,860,861,863,865,867,87,872,873,875,878,879,88,880,884,886,887,888,889,89,890,892,893,894,896,898,90,900,902,903,904,905,906,908,909,91,913,914,915,916,918,919,92,920,921,924,925,929,93,930,932,934,937,939,94,940,943,944,945,947,948,949,95,953,955,958,959,960,961,962,965,966,967,969,97,972,973,976,978,979,98,982,983,984,985,987,988,989,99,990,991,992,993,995,997,998,999".split(","));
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
      (detailIds.has(String(site.id)) ? '<a class="text-sm text-brand" href="' + esc(abs("site/" + site.id + ".html")) + '">查看详情</a>' : "") +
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
