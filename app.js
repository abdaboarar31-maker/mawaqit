'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const dayKey = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
const vib = (p) => navigator.vibrate && navigator.vibrate(p);
const S = { lang: "auto", theme: "auto", fmt: "12", method: "4", school: "0", notif: false, qf: 1.55, ...LS.get("abd_s", {}) };
const saveS = () => LS.set("abd_s", S);
const P = { timings: null, date: null, coords: LS.get("abd_loc", null), qibla: null, day: null };
const L = () => { if (S.lang !== "auto") return S.lang; const l = (navigator.language || "ar").slice(0, 2); return T[l] ? l : "ar"; };
const t = (k) => (T[L()] && T[L()][k]) ?? T.ar[k];
const KEYS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
const IC = [
  '<path d="M4 21v-8a8 8 0 0116 0v8"/><path d="M12 2v3"/><path d="M9 21v-4a3 3 0 016 0v4"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
  '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5"/><path d="M9 8h6"/>',
  '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'
];

/* ---------- الثيم واللغة ---------- */
function applyTheme() {
  const light = S.theme === "light" || (S.theme === "auto" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.classList.toggle("light", light);
  $("meta[name=theme-color]").content = light ? "#f3f5fa" : "#060912";
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyTheme);

function renderAll() {
  const l = L();
  document.documentElement.lang = l; document.documentElement.dir = T[l].dir;
  $("#ttl").textContent = t("title"); $("#inst").textContent = t("inst");
  if (!P.timings && !$("#loc").textContent) setLoc(t("locWait"));
  $("#nav").innerHTML = t("nav").map((n, i) => `<button class="nb${i === tab ? " on" : ""}" data-i="${i}" type="button"><svg viewBox="0 0 24 24">${IC[i]}</svg><span>${n}</span></button>`).join("");
  renderHome(); renderQibla(); renderAdhkar(); renderQuran(); renderSteps(); renderSettings();
  measure();
}
function measure() {
  const r = document.documentElement.style, n = $("#nav");
  r.setProperty("--hh", $(".top").offsetHeight + "px");
  r.setProperty("--nh", n.offsetHeight + (parseFloat(getComputedStyle(n).bottom) || 0) + "px");
}
addEventListener("resize", measure);
const setLoc = (x) => { $("#loc").textContent = x; };

/* ---------- التنقل ---------- */
let tab = 0;
function go(i) {
  tab = i; vib(8);
  $$(".tab").forEach((s, k) => s.classList.toggle("on", k === i));
  $$(".nb").forEach((b, k) => b.classList.toggle("on", k === i));
  $("#scroll").scrollTo({ top: 0 });
  if (i === 1) { startCompass(false); updNeedle(); }
  if (i === 3 && !Q.opened) { Q.opened = true; openSurah(LS.get("abd_q", 1)); }
}
$("#nav").addEventListener("click", (e) => { const b = e.target.closest(".nb"); if (b) go(+b.dataset.i); });

/* ---------- المواقيت ---------- */
function fmt(raw) {
  let [h, m] = raw.split(" ")[0].split(":").map(Number); const mm = String(m).padStart(2, "0");
  if (S.fmt === "24") return String(h).padStart(2, "0") + ":" + mm;
  const s = L() === "ar" ? (h >= 12 ? "م" : "ص") : h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  return h + ":" + mm + " " + s;
}
const toDate = (raw) => { const [h, m] = raw.split(" ")[0].split(":").map(Number); const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), h, m, 0); };
const prList = () => KEYS.map((k, i) => ({ k, l: t("pr")[i], raw: P.timings[k], d: toDate(P.timings[k]) }));

function renderHome() {
  $("#t0").innerHTML = `<div class="hero"><span class="pill">${t("next")}</span><h2 id="hn">--</h2><div class="ht" id="ht">--:--</div><div class="cd"><i></i><b id="hc">--:--:--</b></div><div class="bar"><u id="hb"></u></div><p class="hj" id="hd"></p></div><h3 class="sec">${t("today")}</h3><div class="list" id="pl"></div>`;
  if (!P.timings) return;
  $("#pl").innerHTML = prList().map((p) => `<div class="row" data-k="${p.k}"><span class="dot"></span><b>${p.l}</b><em>${fmt(p.raw)}</em></div>`).join("");
  const h = P.date && P.date.hijri;
  if (h) $("#hd").textContent = `${h.weekday && h.weekday.ar ? h.weekday.ar + "، " : ""}${h.day} ${h.month.ar} ${h.year} هـ`;
  tick();
}

function tick() {
  if (!P.timings) return;
  if (P.day && P.day !== dayKey()) { P.day = null; if (P.coords) loadTimes(P.coords.lat, P.coords.lng); return; }
  const now = new Date(), list = prList(), i = list.findIndex((p) => p.d > now);
  let nx, pv;
  if (i < 0) { nx = { ...list[0], d: new Date(list[0].d.getTime() + 864e5) }; pv = list[5]; }
  else { nx = list[i]; pv = i > 0 ? list[i - 1] : { d: new Date(list[5].d.getTime() - 864e5) }; }
  const df = Math.max(0, Math.floor((nx.d - now) / 1e3)), p2 = (n) => String(n).padStart(2, "0");
  $("#hn").textContent = nx.l; $("#ht").textContent = fmt(nx.raw);
  $("#hc").textContent = `${p2(Math.floor(df / 3600))}:${p2(Math.floor((df % 3600) / 60))}:${p2(df % 60)}`;
  $("#hb").style.width = Math.min(100, Math.max(0, ((now - pv.d) / (nx.d - pv.d)) * 100)) + "%";
  $$(".row").forEach((r) => { const q = list.find((x) => x.k === r.dataset.k); r.classList.toggle("next", r.dataset.k === nx.k && i >= 0); r.classList.toggle("past", q.d <= now); });
  if (df === 0 && nx.k !== "Sunrise") notify(nx);
}
setInterval(tick, 1000);

let lastN = "";
function notify(p) {
  const id = dayKey() + p.k;
  if (!S.notif || lastN === id || !("Notification" in window) || Notification.permission !== "granted") return;
  lastN = id; const o = { body: fmt(p.raw), icon: "icon-192.png", vibrate: [200, 100, 200] };
  navigator.serviceWorker && navigator.serviceWorker.ready ? navigator.serviceWorker.ready.then((r) => r.showNotification(p.l, o)).catch(() => new Notification(p.l, o)) : new Notification(p.l, o);
}

async function loadTimes(lat, lng) {
  const key = [lat.toFixed(2), lng.toFixed(2), dayKey(), S.method, S.school].join("|");
  try {
    const j = await (await fetch(`https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${S.method}&school=${S.school}`)).json();
    P.timings = j.data.timings; P.date = j.data.date; LS.set("abd_t", { key, tm: P.timings, dt: P.date });
  } catch {
    const c = LS.get("abd_t");
    if (c && c.key === key) { P.timings = c.tm; P.date = c.dt; } else if (!P.timings) { setLoc(t("offline")); return; }
  }
  P.day = dayKey(); renderHome();
}

function locate() {
  const c = LS.get("abd_t"), pl = LS.get("abd_place");
  if (c && c.key.split("|")[2] === dayKey() && c.key.split("|").length === 5) { P.timings = c.tm; P.date = c.dt; P.day = dayKey(); renderHome(); }
  if (pl) setLoc(pl);
  if (P.coords) useCoords(P.coords, true);
  if (!navigator.geolocation || !isSecureContext) { if (!P.coords) setLoc(t("noGeo")); return; }
  navigator.geolocation.getCurrentPosition(
    (g) => {
      const n = { lat: g.coords.latitude, lng: g.coords.longitude };
      const same = P.coords && Math.abs(P.coords.lat - n.lat) < 0.02 && Math.abs(P.coords.lng - n.lng) < 0.02;
      P.coords = n; LS.set("abd_loc", n); if (!same) useCoords(n);
    },
    (e) => { if (!P.coords) setLoc(e && e.code === 1 ? t("denied") : t("noGps")); },
    { timeout: 15000, maximumAge: 600000 }
  );
}
async function useCoords({ lat, lng }, quiet) {
  P.qibla = qiblaDeg(lat, lng); renderQiblaInfo(); loadTimes(lat, lng);
  if (quiet) return;
  try {
    const d = (await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=${L()}`)).json()).address || {};
    const p = d.city || d.town || d.village || d.state || ""; if (p) { setLoc(p); LS.set("abd_place", p); }
  } catch {}
}

/* ---------- القبلة والبوصلة ---------- */
function qiblaDeg(lat, lng) {
  const r = (d) => (d * Math.PI) / 180, kl = r(21.4225), dl = r(39.8262) - r(lng), ul = r(lat);
  return ((Math.atan2(Math.sin(dl), Math.cos(ul) * Math.tan(kl) - Math.sin(ul) * Math.cos(dl)) * 180) / Math.PI + 360) % 360;
}
function distKm(lat, lng) {
  const r = (d) => (d * Math.PI) / 180, a = Math.sin(r(21.4225 - lat) / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(21.4225)) * Math.sin(r(39.8262 - lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
let H = null, cur = 0, absSeen = false, compassOn = false, wasAl = false;
function renderQibla() {
  let k = ""; for (let i = 0; i < 72; i++) { const m = i % 6 === 0; k += `<line y1="-${m ? 92 : 96}" y2="-104" transform="rotate(${i * 5})" class="${m ? "tm" : "tk"}"/>`; }
  $("#t1").innerHTML = `<div class="card c0"><h2>${t("qibla")}</h2><div class="cmp" id="cmp"><i class="ptr"></i><div id="dial"><svg viewBox="-110 -110 220 220"><circle r="106" class="rg"/>${k}<text y="-76" class="nl nn">N</text><text x="78" y="5" class="nl">E</text><text y="86" class="nl">S</text><text x="-78" y="5" class="nl">W</text><g id="qm"><line y1="-14" y2="-70" class="ql"/><rect x="-9" y="-96" width="18" height="18" rx="3" class="kb"/><rect x="-9" y="-91" width="18" height="4" class="kg"/></g><circle r="5" class="cd0"/></svg></div></div><div class="qv" id="qv">--°</div><p class="mu" id="qs"></p><p class="mu" id="qd"></p><button class="btn" id="cbtn" type="button" hidden>${t("cbtn")}</button></div>`;
  $("#cbtn").onclick = () => startCompass(true); renderQiblaInfo(); updNeedle();
}
function renderQiblaInfo() {
  if (P.qibla == null || !$("#qv")) return;
  $("#qv").textContent = P.qibla.toFixed(1) + "°"; $("#qm").setAttribute("transform", `rotate(${P.qibla})`);
  if (P.coords) $("#qd").textContent = `${t("dist")}: ${Math.round(distKm(P.coords.lat, P.coords.lng)).toLocaleString("en")} ${L() === "ar" ? "كم" : "km"}`;
}
function updNeedle() {
  const d = $("#dial"); if (!d) return;
  const tg = H == null ? 0 : -H, dl = ((tg - cur + 540) % 360) - 180; cur += dl; d.style.transform = `rotate(${cur}deg)`;
  const off = P.qibla == null || H == null ? 999 : Math.abs(((P.qibla - H + 540) % 360) - 180), al = off <= 3;
  $("#cmp").classList.toggle("al", al); if (H != null) $("#qs").textContent = al ? t("align") : "";
  if (al && !wasAl) vib(60); wasAl = al;
}
function startCompass(gesture) {
  if (compassOn) return; const D = window.DeviceOrientationEvent;
  if (D && typeof D.requestPermission === "function") {
    if (!gesture) { const b = $("#cbtn"); if (b) b.hidden = false; return; }
    D.requestPermission().then((r) => { if (r === "granted") { listen(); const b = $("#cbtn"); if (b) b.hidden = true; } }).catch(() => {});
  } else listen();
}
function listen() {
  compassOn = true; addEventListener("deviceorientationabsolute", onOri, true); addEventListener("deviceorientation", onOri, true);
  setTimeout(() => { if (H == null && $("#qs")) $("#qs").textContent = t("noSensor"); }, 3500);
}
function onOri(e) {
  if (e.type === "deviceorientationabsolute") absSeen = true; else if (absSeen) return;
  let h = null;
  if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
  else if (typeof e.alpha === "number" && (e.absolute || e.type === "deviceorientationabsolute")) h = (360 - e.alpha) % 360;
  if (h == null || isNaN(h)) return; H = h; updNeedle();
}

/* ---------- الأذكار ---------- */
let cat = "all"; let C = LS.get("abd_c", {}); if (C.day !== dayKey()) C = { day: dayKey(), v: {} };
const ckey = (it) => it.id + "|" + (cat === "all" ? it.c[0] : cat);
function paint(b, n, max) { b.style.setProperty("--p", (n / max) * 100); b.classList.toggle("ok", n >= max); b.firstChild.textContent = n >= max ? "✓" : ar(n) + "/" + ar(max); }
function renderAdhkar() {
  const items = AD.filter((i) => cat === "all" || i.c.includes(cat));
  $("#t2").innerHTML = `<div class="chips">${CATS.map(([k, n]) => `<button class="chip${k === cat ? " on" : ""}" data-c="${k}" type="button">${n}</button>`).join("")}</div>` +
    items.map((it) => { const n = C.v[ckey(it)] || 0; return `<article class="card ad"><h4>${it.t}</h4><p>${it.x}</p><div class="af"><button class="ctr${n >= it.n ? " ok" : ""}" style="--p:${(n / it.n) * 100}" data-k="${ckey(it)}" data-n="${it.n}" type="button"><span>${n >= it.n ? "✓" : ar(n) + "/" + ar(it.n)}</span></button><button class="rs" data-r="${ckey(it)}" type="button">إعادة العدّ</button></div></article>`; }).join("");
}
$("#t2").addEventListener("click", (e) => {
  const c = e.target.closest("[data-c]"); if (c) { cat = c.dataset.c; renderAdhkar(); return; }
  const b = e.target.closest(".ctr"), r = e.target.closest("[data-r]");
  if (b) { const max = +b.dataset.n, k = b.dataset.k, n = (C.v[k] || 0) >= max ? 0 : (C.v[k] || 0) + 1; C.v[k] = n; LS.set("abd_c", C); paint(b, n, max); vib(n >= max ? [30, 40, 30] : 14); }
  if (r) { C.v[r.dataset.r] = 0; LS.set("abd_c", C); const b2 = $(`[data-k="${r.dataset.r}"]`); paint(b2, 0, +b2.dataset.n); }
});

/* ---------- القرآن ---------- */
const Q = { opened: false, list: LS.get("abd_sl", []) };
function renderQuran() {
  document.documentElement.style.setProperty("--qf", S.qf);
  $("#t3").innerHTML = `<div class="qt0"><button class="mb" id="qp" type="button">${t("prev")}</button><select id="qs0"></select><button class="mb" id="qn" type="button">${t("nxt")}</button></div><div class="qt0" style="justify-content:center"><button class="mb" id="fm" type="button">أ −</button><button class="mb" id="fp" type="button">أ +</button></div><div id="qpg"></div>`;
  fillSel();
  $("#qs0").onchange = (e) => openSurah(e.target.value);
  $("#qp").onclick = () => openSurah((LS.get("abd_q", 1)) - 1); $("#qn").onclick = () => openSurah((LS.get("abd_q", 1)) + 1);
  $("#fm").onclick = () => { S.qf = Math.max(1.1, +(S.qf - 0.1).toFixed(2)); saveS(); document.documentElement.style.setProperty("--qf", S.qf); };
  $("#fp").onclick = () => { S.qf = Math.min(2.4, +(S.qf + 0.1).toFixed(2)); saveS(); document.documentElement.style.setProperty("--qf", S.qf); };
  if (Q.opened) openSurah(LS.get("abd_q", 1));
  if (!Q.list.length) fetch("https://api.alquran.cloud/v1/surah").then((r) => r.json()).then((j) => { Q.list = j.data; LS.set("abd_sl", Q.list); fillSel(); }).catch(() => {});
}
function fillSel() {
  const s = $("#qs0"); if (!s) return;
  s.innerHTML = Array.from({ length: 114 }, (_, i) => { const x = Q.list[i]; return `<option value="${i + 1}">${ar(i + 1)}. ${x ? x.name : ""}</option>`; }).join("");
  s.value = LS.get("abd_q", 1);
}
async function openSurah(n) {
  n = Math.min(114, Math.max(1, +n || 1)); LS.set("abd_q", n); $("#qs0").value = n;
  const pg = $("#qpg"); pg.innerHTML = '<div class="ld">…</div>';
  try {
    const d = (await (await fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`)).json()).data, bs = n !== 1 && n !== 9;
    const tx = d.ayahs.map((a, i) => `${bs && i === 0 ? a.text.split(" ").slice(4).join(" ") : a.text} <span class="an">${ar(a.numberInSurah)}</span>`).join(" ");
    pg.innerHTML = `<div class="pg"><div class="sh"><span>${d.name}</span><small>${d.revelationType === "Meccan" ? "مكية" : "مدنية"} · ${ar(d.numberOfAyahs)} آية</small></div>${bs ? '<div class="bs">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : ""}<div class="qt">${tx}</div></div>`;
    $("#scroll").scrollTo({ top: 0 });
  } catch { pg.innerHTML = '<p class="err">تعذّر تحميل السورة، تأكد من اتصالك بالإنترنت.</p>'; }
}

/* ---------- كيف أصلي ---------- */
function renderSteps() {
  $("#t4").innerHTML = `<div class="card"><h2>${t("rak")}</h2><div class="rk">${RAK.map(([n, c]) => `<span>${n}<b>${ar(c)}</b></span>`).join("")}</div></div><div class="tl">${ST.map(([h, p], i) => `<div class="stp"><i>${ar(i + 1)}</i><h4>${h}</h4><p>${p}</p></div>`).join("")}</div>`;
}

/* ---------- الإعدادات ---------- */
const G = [
  ["g1", [["sNotif", "sw", "notif"]]],
  ["g2", [["sMethod", "sel", "method", [["4", "أم القرى"], ["3", "رابطة العالم الإسلامي"], ["5", "الهيئة المصرية العامة للمساحة"], ["2", "أمريكا الشمالية"], ["1", "جامعة العلوم الإسلامية بكراتشي"]]], ["sSchool", "sel", "school", [["0", "جمهور الفقهاء"], ["1", "الحنفي"]]], ["sFmt", "sel", "fmt", [["12", "12"], ["24", "24"]]]]],
  ["g3", [["sLang", "sel", "lang", [["auto", "تلقائي"], ["ar", "العربية"], ["he", "עברית"], ["en", "English"]]], ["sTheme", "sel", "theme", [["auto", "تلقائي"], ["dark", "داكن"], ["light", "فاتح"]]]]]
];
function renderSettings() {
  $("#t5").innerHTML = G.map(([g, rows]) => `<div class="grp"><h3>${t(g)}</h3><div class="rows">${rows.map(([l, ty, k, o]) => `<label class="set"><span>${t(l)}</span>${ty === "sw" ? `<input type="checkbox" class="sw" data-s="${k}"${S[k] ? " checked" : ""}>` : `<select data-s="${k}">${o.map(([v, n]) => `<option value="${v}"${S[k] === v ? " selected" : ""}>${n}</option>`).join("")}</select>`}</label>`).join("")}</div></div>`).join("") +
    `<div class="grp"><h3>${t("g4")}</h3><div class="rows ab"><div class="lg"></div><h3>${t("title")}</h3><p>${t("about")}</p><div class="rt">${t("rights")}</div></div></div>`;
}
$("#t5").addEventListener("change", async (e) => {
  const k = e.target.dataset.s; if (!k) return;
  S[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
  if (k === "notif" && S.notif && "Notification" in window && Notification.permission !== "granted") { const r = await Notification.requestPermission(); if (r !== "granted") { S.notif = false; e.target.checked = false; } }
  saveS(); if (k === "theme") applyTheme(); else if (k === "lang" || k === "fmt") renderAll(); else if ((k === "method" || k === "school") && P.coords) loadTimes(P.coords.lat, P.coords.lng);
});

/* ---------- رسالة أول فتح ---------- */
function welcome() {
  if (LS.get("abd_w", 0)) return false;
  const w = $("#wl");
  w.innerHTML = `<div class="wb"><div class="lg"></div><h2>السلام عليكم ورحمة الله</h2><p class="sub">أهلاً بك في مواقيت الصلاة</p><div class="ft"><div>مواقيت دقيقة بحسب موقعك</div><div>بوصلة القبلة مع تنبيه عند المواجهة</div><div>أذكار وقرآن كريم بخط المصحف</div><div>شرح مبسّط لكيفية الصلاة</div></div><div class="sd">نسأل الله أن يجعل هذا العمل خالصاً لوجهه الكريم، وأن يكتب أجره صدقةً جاريةً لنا ولأموات المسلمين جميعاً، وأن يغفر لهم ويرحمهم.</div><button class="btn" id="wgo" type="button">ابدأ الآن</button></div>`;
  w.hidden = false;
  $("#wgo").onclick = () => { LS.set("abd_w", 1); startCompass(true); w.hidden = true; locate(); };
  return true;
}

/* ---------- التثبيت والتشغيل ---------- */
let dp = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); dp = e; $("#inst").hidden = false; });
$("#inst").onclick = async () => { if (!dp) return; dp.prompt(); await dp.userChoice; dp = null; $("#inst").hidden = true; };
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

applyTheme(); renderAll();
if (!welcome()) { locate(); startCompass(false); }
