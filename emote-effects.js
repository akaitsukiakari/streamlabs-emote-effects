/* ==========================================================================
   Streamlabs Chat Box: emote effects
   - FrankerFaceZ modifiers: ffzW, ffzX, ffzY, ffzSpin, ffzSlide, ffzRainbow,
     ffzHyper, ffzCursed, ffzJam, ffzBounce, ffzArrive, ffzLeave (and any new
     ones FFZ adds with flags this script knows)
   - BetterTTV modifiers: w! h! v! l! r! z! c! p! s!
   - Zero-width emotes: 7TV emotes set as zero-width in the channel, and
     BetterTTV's zero-width emotes (SantaHat, TopHat, cvMask ...)
   Paste this at the END of the Chat Box's JS tab. It adds its own CSS.

   Color filter values for ffzHyper and ffzCursed come from FrankerFaceZ
   (Copyright 2016 Dan Salvato LLC, Apache License 2.0). The rest is MIT.
   ========================================================================== */
(function () {
  "use strict";

  // ---- Settings -----------------------------------------------------------
  const SETTINGS = {
    ffzModifiers: true,  // ffzW, ffzX, ffzSpin ...
    bttvModifiers: true, // w! h! v! ...
    zeroWidth: true,     // stack zero-width emotes on the emote before them
    fixEscapedMessages: true, // rebuild messages Streamlabs shows as &lt; / &gt;
    debug: false,        // true = log each message's HTML to the console
  };

  // ---- Effect flags (FFZ's own numbers, plus BTTV-only ones up high) ----
  const F = {
    HIDDEN: 1, FLIP_X: 2, FLIP_Y: 4, WIDE: 8, SLIDE: 16, APPEAR: 32, LEAVE: 64,
    SPIN: 128, ROT90: 256, RAINBOW: 2048, HYPER: 4096, SHAKE: 8192,
    CURSED: 16384, JAM: 32768, BOUNCE: 65536, ZSPACE: 1 << 17,
    ROT_L: 1 << 24, ROT_R: 1 << 25, PARTY: 1 << 26, BSHAKE: 1 << 27, BWIDE: 1 << 28,
  };
  const BTTV_MODS = {
    "w!": F.BWIDE, "h!": F.FLIP_X, "v!": F.FLIP_Y, "l!": F.ROT_L, "r!": F.ROT_R,
    "z!": F.ZSPACE, "c!": F.CURSED, "p!": F.PARTY, "s!": F.BSHAKE,
  };
  const BTTV_ZW_NAMES = ["SoSnowy", "IceCold", "SantaHat", "TopHat", "ReinDeer",
    "CandyCane", "cvMask", "cvHazmat"];

  // Known FFZ modifier emote IDs, used until FFZ's API answers.
  const ffzMods = new Map([
    ["720507", { flags: 12289, prefix: false }], // ffzHyper
    ["720508", { flags: 3, prefix: false }],     // ffzX
    ["720509", { flags: 5, prefix: false }],     // ffzY
    ["720510", { flags: 2049, prefix: false }],  // ffzRainbow
    ["720729", { flags: 16385, prefix: false }], // ffzCursed
    ["720730", { flags: 32769, prefix: false }], // ffzJam
    ["721137", { flags: 65537, prefix: false }], // ffzBounce
  ]);
  const bttvModIds = new Map(); // BTTV emote id -> flags (if Streamlabs draws w! as an image)
  const zeroWidth = new Set([   // "provider:id"
    "bttv:5e76d399d6581c3724c0f0b8", "bttv:5e76d338d6581c3724c0f0b2",
    "bttv:567b5b520e984428652809b6", "bttv:5849c9a4f52be01a7ee5f79d",
    "bttv:567b5c080e984428652809ba", "bttv:567b5dc00e984428652809bd",
    "bttv:5849c9c8f52be01a7ee5f79e", "bttv:58487cc6f52be01a7ee5f205",
  ]);
  const emoteNames = new Map(); // name -> url, only for rebuilding escaped messages
  [["ffzHyper", 720507], ["ffzX", 720508], ["ffzY", 720509], ["ffzRainbow", 720510],
   ["ffzCursed", 720729], ["ffzJam", 720730], ["ffzBounce", 721137]]
    .forEach(([name, id]) => emoteNames.set(name, "https://cdn.frankerfacez.com/emote/" + id + "/4"));

  const log = (...a) => { if (SETTINGS.debug) console.log("[emote-effects]", ...a); };

  // ---- CSS ----------------------------------------------------------------
  const STYLE_TEXT = `
.sfx{display:inline-block;white-space:nowrap;}
.sfx-stack{display:inline-block;position:relative;white-space:nowrap;}
.sfx-zw{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;}
.sfx-filter{--sfx-f:brightness(1);filter:var(--sfx-f);}
.sfx-rainbow{animation:sfx-hue 2s linear infinite;}
.sfx-party{animation:sfx-hue 1.5s linear infinite;}
@keyframes sfx-hue{from{filter:var(--sfx-f) hue-rotate(0deg);}to{filter:var(--sfx-f) hue-rotate(360deg);}}
.sfx-spin{animation:sfx-spin 1.5s linear infinite;}
@keyframes sfx-spin{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}
.sfx-slide{animation:sfx-slide 1s ease-in-out infinite;}
@keyframes sfx-slide{0%,100%{transform:translateX(0);}25%{transform:translateX(28%);}75%{transform:translateX(-28%);}}
.sfx-shake{animation:sfx-shake .1s steps(1,end) infinite;}
@keyframes sfx-shake{0%{transform:translate(-2px,1px);}10%{transform:translate(3px,-2px);}20%{transform:translate(-1px,-3px);}30%{transform:translate(2px,2px);}40%{transform:translate(-3px,0);}50%{transform:translate(1px,3px);}60%{transform:translate(3px,1px);}70%{transform:translate(-2px,-1px);}80%{transform:translate(0,2px);}90%,100%{transform:translate(1px,-2px);}}
.sfx-bshake{animation:sfx-bshake .5s steps(1,end) infinite;}
@keyframes sfx-bshake{0%{transform:translate(-1px,0);}10%{transform:translate(2px,-1px);}20%{transform:translate(-2px,1px);}30%{transform:translate(1px,2px);}40%{transform:translate(0,-2px);}50%{transform:translate(-2px,-1px);}60%{transform:translate(2px,1px);}70%{transform:translate(-1px,2px);}80%{transform:translate(1px,-1px);}90%,100%{transform:translate(0,0);}}
.sfx-jam{animation:sfx-jam .6s linear infinite;}
@keyframes sfx-jam{0%,100%{transform:translate(0,4px) rotate(-2.5deg) scale(1,1);}25%{transform:translate(3px,0) rotate(3deg) scale(1.08,.88);}50%{transform:translate(0,-4px) rotate(-2.5deg) scale(1,1);}75%{transform:translate(-3px,0) rotate(-8deg) scale(.92,1.12);}}
.sfx-bounce{transform-origin:bottom center;animation:sfx-bounce .5s linear infinite;}
@keyframes sfx-bounce{0%,100%{transform:scale(1,1);}24.9%{transform:scale(1.14,.54);}25%{transform:scale(-1.14,.54);}50%{transform:scale(-1.2,.35);}74.9%{transform:scale(-1.14,.54);}75%{transform:scale(1.14,.54);}}
.sfx-arrive{animation:sfx-arrive 3s linear infinite;}
@keyframes sfx-arrive{0%,19.9%{opacity:0;transform:scale(0);}20%{opacity:0;transform:translateX(-65%) scale(0);}35%{opacity:.4;transform:translateX(-14%) scale(.8);}65%,100%{opacity:1;transform:none;}}
.sfx-leave{animation:sfx-leave 3s linear infinite;}
@keyframes sfx-leave{0%,40%{opacity:1;transform:none;}62%{opacity:.5;transform:translateX(-32%) scale(0,.5);}84.9%{opacity:0;transform:translateX(-65%) scale(0);}85%,100%{opacity:0;transform:scale(0);}}
.sfx-arrleave{animation:sfx-arrleave 6s linear infinite;}
@keyframes sfx-arrleave{0%,9.9%{opacity:0;transform:scale(0);}10%{opacity:0;transform:translateX(-65%) scale(0);}17%{opacity:.4;transform:translateX(-14%) scale(.8);}32.5%,70%{opacity:1;transform:none;}81%{opacity:.5;transform:translateX(-32%) scale(0,.5);}92.4%{opacity:0;transform:translateX(-65%) scale(0);}92.5%,100%{opacity:0;transform:scale(0);}}
`;
  const style = document.createElement("style");
  style.textContent = STYLE_TEXT;
  (document.head || document.documentElement).appendChild(style);

  // ---- Loading emote data -------------------------------------------------
  function getJSON(url) {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = setTimeout(() => ctl && ctl.abort(), 8000);
    return fetch(url, ctl ? { signal: ctl.signal } : undefined)
      .then((r) => (r.ok ? r.json() : null))
      .catch((e) => { log("fetch failed", url, e); return null; })
      .finally(() => clearTimeout(timer));
  }
  const https = (u) => (u && u.startsWith("//") ? "https:" + u : u);

  function addFfzSets(sets) {
    if (!sets) return;
    for (const set of Object.values(sets)) {
      for (const e of (set && set.emoticons) || []) {
        const id = String(e.id);
        if (e.modifier && e.modifier_flags) {
          ffzMods.set(id, { flags: e.modifier_flags, prefix: !!e.modifier_prefix });
        }
        const urls = e.animated || e.urls || {};
        const url = https(urls["4"] || urls["2"] || urls["1"]);
        if (url) emoteNames.set(e.name, url);
      }
    }
  }
  function addBttv(list) {
    for (const e of list || []) {
      if (e.modifier && BTTV_MODS[e.code]) bttvModIds.set(e.id, BTTV_MODS[e.code]);
      if (BTTV_ZW_NAMES.includes(e.code)) zeroWidth.add("bttv:" + e.id);
      if (!e.modifier) emoteNames.set(e.code, "https://cdn.betterttv.net/emote/" + e.id + "/3x");
    }
  }
  function add7tv(list) {
    for (const e of list || []) {
      const id = (e.data && e.data.id) || e.id;
      if (e.flags & 1) zeroWidth.add("7tv:" + id);
      else zeroWidth.delete("7tv:" + id);
      emoteNames.set(e.name, "https://cdn.7tv.app/emote/" + id + "/4x.webp");
    }
  }

  const globalsLoaded = Promise.all([
    getJSON("https://api.frankerfacez.com/v1/set/global").then((r) => r && addFfzSets(r.sets)),
    getJSON("https://api.betterttv.net/3/cached/emotes/global").then((r) => Array.isArray(r) && addBttv(r)),
    getJSON("https://7tv.io/v3/emote-sets/global").then((r) => r && add7tv(r.emotes)),
  ]);
  const rooms = new Map();
  function loadRoom(id) {
    if (!id) return globalsLoaded;
    if (!rooms.has(id)) {
      rooms.set(id, globalsLoaded.then(() => Promise.all([
        getJSON("https://api.frankerfacez.com/v1/room/id/" + id).then((r) => r && addFfzSets(r.sets)),
        getJSON("https://api.betterttv.net/3/cached/users/twitch/" + id).then((r) =>
          r && addBttv([...(r.channelEmotes || []), ...(r.sharedEmotes || [])])),
        getJSON("https://7tv.io/v3/users/twitch/" + id).then((r) =>
          r && r.emote_set && add7tv(r.emote_set.emotes)),
      ])));
    }
    return rooms.get(id);
  }

  // ---- Reading the message --------------------------------------------------
  function emoteInfo(el) {
    let url = el.style && el.style.backgroundImage;
    if (!url || url === "none") {
      const img = el.tagName === "IMG" ? el : el.querySelector("img");
      url = img ? img.src : "";
    }
    let m;
    if ((m = url.match(/frankerfacez\.com\/emote\/(\d+)/))) return { prov: "ffz", id: m[1] };
    if ((m = url.match(/betterttv\.net\/emote\/([0-9a-fA-F]+)/))) return { prov: "bttv", id: m[1] };
    if ((m = url.match(/7tv\.app\/emote\/([0-9A-Za-z]+)/))) return { prov: "7tv", id: m[1] };
    if ((m = url.match(/jtvnw\.net\/emoticons\/v\d\/([^/]+)/))) return { prov: "twitch", id: m[1] };
    return { prov: "", id: "" };
  }
  const isEmoteEl = (n) => n.nodeType === 1 &&
    (n.classList.contains("emote") || n.classList.contains("emoji") || n.tagName === "IMG");

  // Units: emotes and words, in order. Whitespace is not a unit.
  function readUnits(msg) {
    const units = [];
    for (const node of [...msg.childNodes]) {
      if (node.nodeType === 3) {
        const re = /\S+/g;
        let m;
        while ((m = re.exec(node.nodeValue))) {
          units.push({ kind: "word", node, text: m[0], start: m.index, end: m.index + m[0].length });
        }
      } else if (isEmoteEl(node)) {
        units.push({ kind: "emote", node, ...emoteInfo(node) });
      } else if (node.nodeType === 1) {
        units.push({ kind: "other", node });
      }
    }
    for (const u of units) {
      u.flags = 0;
      if (u.kind === "word" && SETTINGS.bttvModifiers && BTTV_MODS[u.text]) {
        u.prefixMod = BTTV_MODS[u.text];
      } else if (u.kind === "emote") {
        if (SETTINGS.bttvModifiers && u.prov === "bttv" && bttvModIds.has(u.id)) {
          u.prefixMod = bttvModIds.get(u.id);
        } else if (SETTINGS.ffzModifiers && u.prov === "ffz" && ffzMods.has(u.id)) {
          const mod = ffzMods.get(u.id);
          if (mod.prefix) u.prefixMod = mod.flags; else u.suffixMod = mod.flags;
        } else if (SETTINGS.zeroWidth && zeroWidth.has(u.prov + ":" + u.id)) {
          u.zw = true;
        }
      }
    }
    return units;
  }

  // Decide which modifiers go on which emote, and which emotes stack.
  function plan(units) {
    let pending = 0;
    let pendingUnits = [];
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.prefixMod) { pending |= u.prefixMod; pendingUnits.push(u); continue; }
      if (u.kind === "emote" && !u.suffixMod) {
        if (pending) { u.flags |= pending; pendingUnits.forEach((p) => (p.remove = true)); }
        let j = i + 1;
        while (j < units.length && units[j].suffixMod) {
          u.suffixFlags = (u.suffixFlags || 0) | units[j].suffixMod;
          units[j].remove = true;
          j++;
        }
        i = j - 1;
      }
      pending = 0;
      pendingUnits = [];
    }
    let prev = null;
    for (const u of units) {
      if (u.remove) continue;
      if (u.zw && prev && prev.kind === "emote") u.stackOn = prev.stackOn || prev;
      prev = u;
    }
    // Effects after a zero-width emote apply to the whole stack.
    for (const u of units) {
      if (!u.suffixFlags) continue;
      if (u.stackOn) u.stackOn.stackFlags = (u.stackOn.stackFlags || 0) | u.suffixFlags;
      else u.flags |= u.suffixFlags;
    }
  }

  // ---- Changing the DOM -----------------------------------------------------
  function trimBefore(node) {
    let p = node.previousSibling;
    while (p && p.nodeType === 3) {
      const t = p.nodeValue.replace(/\s+$/, "");
      p.nodeValue = t;
      if (t) break;
      p = p.previousSibling;
    }
  }
  function trimAfter(node) {
    let n = node.nextSibling;
    while (n && n.nodeType === 3) {
      const t = n.nodeValue.replace(/^\s+/, "");
      n.nodeValue = t;
      if (t) break;
      n = n.nextSibling;
    }
  }

  function removeUnits(units) {
    const byNode = new Map();
    for (const u of units) {
      if (!u.remove) continue;
      if (u.kind === "word") {
        if (!byNode.has(u.node)) byNode.set(u.node, []);
        byNode.get(u.node).push(u);
      } else if (u.prefixMod) {
        trimAfter(u.node);
        u.node.remove();
      } else {
        trimBefore(u.node);
        u.node.remove();
      }
    }
    for (const [node, list] of byNode) {
      let text = node.nodeValue;
      for (const u of list.sort((a, b) => b.start - a.start)) {
        let end = u.end;
        while (end < text.length && /\s/.test(text[end])) end++;
        text = text.slice(0, u.start) + text.slice(end);
      }
      node.nodeValue = text;
      if (!text.trim() && list.length) {
        // the modifier was the last word before an emote: drop the leftover space too
        node.nodeValue = text.replace(/\s+$/, "");
      }
    }
  }

  function wrap(node, cls) {
    const s = document.createElement("span");
    s.className = "sfx " + cls;
    node.parentNode.insertBefore(s, node);
    s.appendChild(node);
    return s;
  }

  function onImageReady(el, fn) {
    const img = el.tagName === "IMG" ? el : el.querySelector("img");
    if (!img || (img.complete && img.naturalWidth)) { requestAnimationFrame(fn); return; }
    img.addEventListener("load", () => requestAnimationFrame(fn), { once: true });
  }

  // Wraps the emote in one span per effect; returns the outermost span.
  function applyEffects(start, f, emoteEl) {
    let node = start;
    if (f & F.ZSPACE) trimBefore(node);
    if (!(f & ~(F.ZSPACE | F.HIDDEN))) return node;

    if ((f & F.APPEAR) && (f & F.LEAVE)) node = wrap(node, "sfx-arrleave");
    else if (f & F.APPEAR) node = wrap(node, "sfx-arrive");
    else if (f & F.LEAVE) node = wrap(node, "sfx-leave");
    if (f & F.SLIDE) node = wrap(node, "sfx-slide");
    if (f & F.SPIN) node = wrap(node, "sfx-spin");
    if (f & (F.SHAKE | F.HYPER)) node = wrap(node, "sfx-shake");
    if (f & F.BSHAKE) node = wrap(node, "sfx-bshake");
    if (f & F.JAM) node = wrap(node, "sfx-jam");
    if (f & F.BOUNCE) node = wrap(node, "sfx-bounce");

    const filters = [];
    if (f & F.CURSED) filters.push("grayscale(1) brightness(0.7) contrast(2.5)");
    if (f & F.HYPER) filters.push("brightness(0.2) sepia(1) brightness(2.2) contrast(3) saturate(8)");
    if (f & F.PARTY) filters.push("sepia(0.5) saturate(2.5)");
    if (filters.length || (f & (F.RAINBOW | F.PARTY))) {
      const cls = (f & F.PARTY) ? " sfx-party" : (f & F.RAINBOW) ? " sfx-rainbow" : "";
      node = wrap(node, "sfx-filter" + cls);
      if (filters.length) node.style.setProperty("--sfx-f", filters.join(" "));
    }

    let rot = 0;
    if (f & F.ROT90) rot += 90;
    if (f & F.ROT_L) rot -= 90;
    if (f & F.ROT_R) rot += 90;
    const flipX = (f & F.FLIP_X) ? -1 : 1;
    const flipY = (f & F.FLIP_Y) ? -1 : 1;
    if (rot || flipX < 0 || flipY < 0 || (f & (F.WIDE | F.BWIDE))) {
      const outer = wrap(node, "sfx-static");
      const set = (sx) => {
        outer.style.transform = `scale(${sx * flipX},${flipY})` + (rot ? ` rotate(${rot}deg)` : "");
      };
      set(1);
      if (f & (F.WIDE | F.BWIDE)) {
        onImageReady(emoteEl, () => {
          const sx = 2; // w! and ffzW both double the emote's own width
          const w = outer.offsetWidth;
          const extra = ((sx - 1) * w) / 2 + "px";
          outer.style.marginLeft = extra;
          outer.style.marginRight = extra;
          set(sx);
        });
      }
      node = outer;
    }
    return node;
  }

  function stack(base, overlay) {
    let st = base.parentNode && base.parentNode.classList &&
      base.parentNode.classList.contains("sfx-stack") ? base.parentNode : null;
    if (!st) {
      st = document.createElement("span");
      st.className = "sfx-stack";
      base.parentNode.insertBefore(st, base);
      st.appendChild(base);
    }
    trimBefore(overlay);
    const zw = document.createElement("span");
    zw.className = "sfx-zw";
    overlay.parentNode.insertBefore(zw, overlay);
    zw.appendChild(overlay);
    st.appendChild(zw);
  }

  // ---- Rebuilding messages Streamlabs escaped twice ------------------------
  function rebuild(msg, detail) {
    let body = detail.body || "";
    const action = body.match(/^\u0001ACTION (.*)\u0001$/);
    if (action) body = action[1];
    const chars = Array.from(body);
    const ranges = [];
    const tag = detail.tags && detail.tags.emotes;
    if (tag) {
      for (const part of tag.split("/")) {
        const [id, pos] = part.split(":");
        for (const r of (pos || "").split(",")) {
          const [a, b] = r.split("-").map(Number);
          if (!isNaN(a) && !isNaN(b)) ranges.push({ a, b, url: "https://static-cdn.jtvnw.net/emoticons/v2/" + id + "/default/dark/3.0" });
        }
      }
    }
    ranges.sort((x, y) => x.a - y.a);
    const out = [];
    const emoteSpan = (url) => {
      const s = document.createElement("span");
      s.className = "emote";
      s.style.backgroundImage = `url("${url}")`;
      const img = document.createElement("img");
      img.src = url;
      s.appendChild(img);
      return s;
    };
    const pushText = (text) => {
      for (const piece of text.split(/(\s+)/)) {
        if (!piece) continue;
        const url = !/\s/.test(piece) && emoteNames.get(piece);
        out.push(url ? emoteSpan(url) : document.createTextNode(piece));
      }
    };
    let i = 0;
    for (const r of ranges) {
      if (r.a > i) pushText(chars.slice(i, r.a).join(""));
      out.push(emoteSpan(r.url));
      i = r.b + 1;
    }
    if (i < chars.length) pushText(chars.slice(i).join(""));
    msg.replaceChildren(...out);
  }

  // ---- Main -----------------------------------------------------------------
  function processMessage(msg, detail) {
    if (msg.dataset.sfxDone) return;
    msg.dataset.sfxDone = "1";
    log("before", msg.innerHTML);
    if (SETTINGS.fixEscapedMessages && /&(lt|gt);/.test(msg.textContent) &&
        !/&(lt|gt);/.test(detail.body || "")) {
      rebuild(msg, detail);
    }
    const units = readUnits(msg);
    plan(units);
    removeUnits(units);
    const outer = new Map();
    for (const u of units) {
      if (u.kind === "emote" && !u.remove) outer.set(u, applyEffects(u.node, u.flags, u.node));
    }
    for (const u of units) {
      if (u.stackOn && !u.remove) stack(outer.get(u.stackOn), outer.get(u));
    }
    for (const u of units) {
      if (u.stackFlags) {
        const st = outer.get(u).parentNode;
        if (st && st.classList.contains("sfx-stack")) applyEffects(st, u.stackFlags, u.node);
      }
    }
    log("after", msg.innerHTML);
  }

  function findMessage(detail) {
    let row = null;
    if (detail.messageId) row = document.querySelector('[data-id="' + CSS.escape(detail.messageId) + '"]');
    if (!row && detail.from) {
      const rows = document.querySelectorAll('[data-from="' + CSS.escape(detail.from) + '" i]');
      row = rows[rows.length - 1] || null;
    }
    if (!row) return null;
    return row.querySelector(".message") || row;
  }

  document.addEventListener("onEventReceived", (event) => {
    const detail = event && event.detail;
    if (!detail || String(detail.command).toUpperCase() !== "PRIVMSG") return;
    const roomId = detail.tags && detail.tags["room-id"];
    const msg = findMessage(detail);
    if (!msg) { log("message not found", detail); return; }
    // Wait for emote lists (only slow for the first message), at most 2s.
    Promise.race([loadRoom(roomId), new Promise((r) => setTimeout(r, 2000))])
      .then(() => processMessage(msg, detail))
      .catch((e) => console.error("[emote-effects]", e));
  });
})();
