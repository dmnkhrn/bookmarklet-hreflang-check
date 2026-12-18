// hreflang Cluster Check – readable source of the bookmarklet.
// Build the bookmarklet with:  node build.js   (writes hreflang-bookmarklet.txt)
// Only use full-line // comments here: build.js removes them and joins all lines.
(function () {

  // Settings: request timeout (ms) and max. parallel requests
  const TO = 15000,
    MAXP = 4;

  // Helpers: URL handling, text shortening, HTML escaping
  const isUrl = (u) => {
    try {
      new URL(u);
      return true;
    } catch (e) {
      return false;
    }
  };
  const cross = (u) => {
    try {
      return new URL(u).origin !== location.origin;
    } catch (e) {
      return false;
    }
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const norm = (u, b) => {
    try {
      const x = new URL(u, b || location.href);
      x.hash = "";
      return x.href;
    } catch (e) {
      return u || "";
    }
  };
  const badUrl = (h, b) => {
    try {
      const x = new URL(h, b || location.href);
      return /^https?:$/.test(x.protocol) && !/^[a-z0-9.\-_\[\]:]+$/i.test(x.hostname);
    } catch (e) {
      return true;
    }
  };
  const isHttp = (u) => {
    try {
      return /^https?:$/.test(new URL(u).protocol);
    } catch (e) {
      return false;
    }
  };
  const short = (t) => (t.length > 80 ? t.slice(0, 80) + "…" : t);
  const twin = (a, b) => a !== b && a.replace(/\/$/, "") === b.replace(/\/$/, "");
  const inHead = (el) => !!el.closest("head");
  const esc = (s) =>
    String(s).replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );

  // Valid codes: ISO 639-1 languages (L1), ISO 3166-1 alpha-2 regions (R2),
  // ISO 15924 scripts (S4, from unicode.org, without the private-use range Qaaa-Qabx)
  const L1 = new Set(
      "aa ab ae af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu".split(
        " ",
      ),
    ),
    R2 = new Set(
      "ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug um us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw".split(
        " ",
      ),
    );
  const S4 = new Set(
    "adlm afak aghb ahom arab aran armi armn avst bali bamu bass batk beng berf bhks blis bopo brah brai bugi buhd cakm cans cari cham cher chis chrs cirt copt cpmn cprt cyrl cyrs deva diak dogr dsrt dupl egyd egyh egyp elba elym ethi gara geok geor glag gong gonm goth gran grek gujr gukh guru hanb hang hani hano hans hant hatr hebr hira hluw hmng hmnp hntl hrkt hung inds ital jamo java jpan jurc kali kana kawi khar khmr khoj kitl kits knda kore kpel krai kthi lana laoo latf latg latn leke lepc limb lina linb lisu loma lyci lydi mahj maka mand mani marc maya medf mend merc mero mlym modi mong moon mroo mtei mult mymr nagm nand narb nbat newa nkdb nkgb nkoo nshu ogam olck onao orkh orya osge osma ougr palm pauc pcun pelm perm phag phli phlp phlv phnx plrd piqd prti psin ranj rjng rohg roro runr samr sara sarb saur seal sgnw shaw shrd shui sidd sidt sind sinh sogd sogo sora soyo sund sunu sylo syrc syre syrj syrn tagb takr tale talu taml tang tavt tayo telu teng tfng tglg thaa thai tibt tirh tnsa todr tols toto tutg ugar vaii visp vith wara wcho wole xpeo xsux yezi yiii zanb zinh zmth zsye zsym zxxx zyyy zzzz".split(
      " ",
    ),
  );

  // Common mistakes: country or legacy code used instead of the language code
  const HINT = {
    jp: "ja",
    cn: "zh",
    dk: "da",
    gr: "el",
    cz: "cs",
    ua: "uk",
    iw: "he",
    in: "id",
    ji: "yi",
  };

  // Validates one hreflang value. Returns an error message or null
  const badCode = (c) => {
    if (c === "") return "leerer hreflang-Wert";
    const l = c.toLowerCase();
    if (l === "x-default") return null;
    if (c.includes("_"))
      return (
        "Unterstrich statt Bindestrich (richtig wäre \u201e" + c.replace(/_/g, "-") + "\u201c)"
      );
    const p = l.split("-");
    const lg = p[0];
    if (!L1.has(lg))
      return HINT[lg]
        ? "\u201e" +
            lg +
            "\u201c ist kein Sprachcode (gemeint ist vermutlich \u201e" +
            HINT[lg] +
            "\u201c)"
        : R2.has(lg)
          ? "\u201e" +
            lg +
            "\u201c ist ein Länder-, kein Sprachcode – hreflang beginnt immer mit der Sprache, z. B. de-" +
            lg.toUpperCase()
          : "\u201e" + lg + "\u201c ist kein ISO-639-1-Sprachcode";
    let r = p.slice(1);
    if (r.length && /^[a-z]{4}$/.test(r[0])) {
      if (!S4.has(r[0]))
        return (
          "\u201e" +
          r[0][0].toUpperCase() +
          r[0].slice(1) +
          "\u201c ist kein ISO-15924-Schriftcode (z. B. Hant, Hans, Latn, Cyrl)"
        );
      r = r.slice(1);
    }
    if (r.length > 1)
      return "zu viele Bestandteile (erlaubt: Sprache, optional Schrift und Region)";
    if (r.length && !R2.has(r[0]))
      return (
        "\u201e" +
        r[0].toUpperCase() +
        "\u201c ist kein ISO-3166-1-Alpha-2-Regionscode" +
        (r[0] === "uk"
          ? " (reservierter Code ohne Wirkung, für Großbritannien richtig: GB)"
          : /^\d{3}$/.test(r[0])
            ? " (numerische Regionen unterstützt Google nicht, die Doku nennt es-419 ausdrücklich als Beispiel)"
            : "")
      );
    return null;
  };

  // Effective base URL (respects <base href>)
  const baseOf = (root, url) => {
    const b = root.querySelector("base[href]");
    if (b) {
      try {
        return new URL(b.getAttribute("href"), url).href;
      } catch (e) {}
    }
    return url;
  };

  // Parses an HTTP Link header into {href, rel[], hl}
  const linkHdr = (v) =>
    (v || "")
      .split(/,(?=\s*<)/)
      .map((x) => {
        const m = /^\s*<([^>]*)>(.*)$/.exec(x);
        if (!m) return null;
        const pr = {};
        m[2].split(";").forEach((q) => {
          const kv = /^\s*([a-z-]+)\s*=\s*"?([^"]*)"?\s*$/i.exec(q);
          if (kv) pr[kv[1].toLowerCase()] = kv[2];
        });
        return { href: m[1], rel: (pr.rel || "").toLowerCase().split(/\s+/), hl: pr.hreflang };
      })
      .filter(Boolean);

  // Parses X-Robots-Tag: noindex for Google vs. other bots (user-agent prefixes).
  // amb = noindex not directly after a bot prefix (merged headers make it ambiguous)
  const xrob = (v) => {
    const o = { google: false, other: [], amb: [] };
    let ua = null,
      pos = 0;
    (v || "").split(/,(?!\s*\d{1,2}[\s-][a-z]{3}[\s-]\d{2,4})/i).forEach((t) => {
      t = t.trim();
      const m = /^([a-z0-9_.-]+)\s*:\s*(.*)$/i.exec(t);
      if (
        m &&
        !/^(unavailable_after|max-snippet|max-image-preview|max-video-preview)$/i.test(m[1])
      ) {
        ua = m[1].toLowerCase();
        t = m[2].trim();
        pos = 0;
      } else pos++;
      if (/^(noindex|none)$/i.test(t)) {
        if (!ua || ua === "googlebot") o.google = true;
        else {
          if (!o.other.includes(ua)) o.other.push(ua);
          if (pos > 0 && !o.amb.includes(ua)) o.amb.push(ua);
        }
      }
    });
    return o;
  };

  // Reads hreflang tags from a parsed document. Tags in <body>, without href,
  // with invalid URLs or non-http(s) targets are reported in `bad` and skipped
  const parse = (root, base, bad, notes) =>
    [...root.querySelectorAll('link[rel~="alternate" i][hreflang]')]
      .map((el) => {
        const code = (el.getAttribute("hreflang") || "").trim();
        const lang = code.toLowerCase();
        const h = el.getAttribute("href");
        if (!inHead(el)) {
          if (bad)
            bad.push(
              "hreflang-Tag " +
                lang +
                (h ? " (" + short(h.trim()) + ")" : "") +
                " steht im <body> statt im <head> und wird von Google ignoriert",
            );
          return null;
        }
        if (h === null || !h.trim()) {
          if (bad)
            bad.push(
              "hreflang-Tag " +
                lang +
                " hat " +
                (h === null ? "kein href-Attribut" : "ein leeres href") +
                " und wird ignoriert",
            );
          return null;
        }
        let pr = "";
        if (badUrl(h, base)) {
          if (bad)
            bad.push(
              "hreflang-Tag " +
                lang +
                " hat keine gültige URL (" +
                short(h.trim()) +
                ") und wird ignoriert",
            );
          return null;
        }
        pr = new URL(h, base || location.href).protocol;
        if (!/^https?:$/.test(pr)) {
          if (bad)
            bad.push(
              "hreflang-Tag " +
                lang +
                " zeigt nicht auf eine http(s)-URL (" +
                short(h.trim()) +
                ") und wird ignoriert",
            );
          return null;
        }
        if (notes && h.includes("#"))
          notes.push(
            "hreflang-Tag " +
              lang +
              " enthält ein Fragment (#…): " +
              short(h.trim()) +
              ". Google ignoriert Fragmente, verglichen wird die URL ohne Fragment",
          );
        return {
          lang,
          code,
          href: norm(h, base),
          relHref: /^https?:\/\//i.test(h.trim()) ? null : h.trim(),
        };
      })
      .filter(Boolean);

  // Collects everything checked for one page: hreflang, canonical, meta robots,
  // noscript tags, Link header, X-Robots-Tag
  const info = (root, base0, xr, ns, lh) => {
    const bad = [],
      notes = [];
    let alts = [],
      canonH = [],
      metaNi = false,
      base = base0;
    if (root) {
      base = baseOf(root, base0);
      (ns || []).forEach((t) =>
        (t.replace(/<!--[\s\S]*?(?:-->|$)/g, "").match(/<(link|meta)\b[^>]*>/gi) || [])
          .filter((x) =>
            /hreflang|rel\s*=\s*["']?[^"'>]*\bcanonical\b|name\s*=\s*["']?(robots|googlebot)/i.test(
              x,
            ),
          )
          .forEach((x) =>
            bad.push(
              "Tag in <noscript> wird ignoriert: " +
                short(x) +
                " – mit aktiviertem JavaScript (Browser, rendernder Googlebot) ist das kein Tag, sondern Text",
            ),
          ),
      );
      const NI = /noindex|\bnone\b/;
      const metas = [
        ...root.querySelectorAll('meta[name="robots" i],meta[name="googlebot" i]'),
      ].map((m) => ({ h: inHead(m), c: (m.getAttribute("content") || "").toLowerCase() }));
      const cl = [...root.querySelectorAll('link[rel~="canonical" i]')];
      alts = parse(root, base, bad, notes);
      cl.filter((el) => !inHead(el)).forEach((el) =>
        bad.push(
          "Canonical " +
            short((el.getAttribute("href") || "").trim()) +
            " steht im <body> statt im <head> und wird von Google ignoriert",
        ),
      );
      metas
        .filter((m) => !m.h && NI.test(m.c))
        .forEach((m) =>
          bad.push(
            "Meta-Robots \u201e" +
              short(m.c) +
              "\u201c steht im <body> statt im <head> – Google erwartet es im <head>, ob es im <body> wirkt, ist nicht dokumentiert",
          ),
        );
      if (
        [
          ...root.querySelectorAll(
            'link[rel~="alternate" i][hreflang],link[rel~="canonical" i],meta[name="robots" i],meta[name="googlebot" i]',
          ),
        ].some((el) => !inHead(el))
      )
        bad.push(
          "Hinweis zu <body>-Fundstellen: Häufige Ursache ist ein Element, das nicht in den <head> gehört (z. B. <img>, <iframe>, <div> oder Text). Es beendet den <head> beim Parsen vorzeitig, alle folgenden Tags landen im <body>.",
        );
      metaNi = metas.some((m) => m.h && NI.test(m.c));
      canonH = [
        ...new Set(
          cl
            .filter(inHead)
            .map((el) => {
              const h = el.getAttribute("href");
              if (h === null || !h.trim()) {
                bad.push(
                  "Canonical hat " +
                    (h === null ? "kein href-Attribut" : "ein leeres href") +
                    " und wird ignoriert",
                );
                return null;
              }
              if (badUrl(h, base)) {
                bad.push(
                  "Canonical hat keine gültige URL (" + short(h.trim()) + ") und wird ignoriert",
                );
                return null;
              }
              if (!isHttp(norm(h, base))) {
                bad.push(
                  "Canonical zeigt nicht auf eine http(s)-URL (" +
                    short(h.trim()) +
                    ") und wird ignoriert",
                );
                return null;
              }
              if (h.includes("#"))
                notes.push(
                  "Canonical enthält ein Fragment (#…): " +
                    short(h.trim()) +
                    ". Google ignoriert Fragmente, verglichen wird die URL ohne Fragment",
                );
              return norm(h, base);
            })
            .filter(Boolean),
        ),
      ];
    }
    const canon = canonH.slice();
    linkHdr(lh).forEach((e) => {
      if (!isHttp(norm(e.href, base0))) return;
      const h = norm(e.href, base0);
      if (e.rel.includes("alternate") && e.hl != null)
        alts.push({
          lang: e.hl.trim().toLowerCase(),
          code: e.hl.trim(),
          href: h,
          src: "h",
          relHref: /^https?:\/\//i.test(e.href.trim()) ? null : e.href.trim(),
        });
      if (e.rel.includes("canonical") && !canon.includes(h)) canon.push(h);
    });
    const xg = xrob(xr);
    xg.other.forEach((b) =>
      notes.push(
        "X-Robots-Tag: noindex gilt nur für " +
          b +
          ", nicht für Google" +
          (xg.amb.includes(b)
            ? ". Nicht eindeutig: Der Browser fügt mehrere X-Robots-Tag-Header zu einem zusammen. Stammt das noindex nach „" +
              b +
              ":“ aus einem eigenen Header, gilt es auch für Google. Bitte die Header direkt prüfen (z. B. mit curl -I)"
            : ""),
      ),
    );
    return {
      bad,
      notes,
      alts,
      metaNi,
      canonH,
      canon,
      noindex: metaNi ? "Meta-Robots" : xg.google ? "X-Robots-Tag" : null,
      error: null,
      redirect: null,
    };
  };

  // Codes a page assigns to URL u (lowercase, sorted)
  const codesIn = (alts, u) =>
    [...new Set(alts.filter((a) => a.href === u).map((a) => a.lang))].sort();

  // Start page: read the live DOM (used for comparison and fallback only)
  const loc = norm(location.href);
  const dom = info(
    document,
    location.href,
    null,
    [...document.querySelectorAll("noscript")].map((n) => n.textContent),
  );
  dom.fromDom = true;

  // Tracking parameters that are removed from the start URL
  const TRK =
    /^(utm_.*|gclid|gclsrc|dclid|gbraid|wbraid|fbclid|msclkid|yclid|ttclid|twclid|li_fat_id|mc_cid|mc_eid|_ga|_gl|igshid|srsltid|_hsenc|_hsmi|mkt_tok)$/i;
  const strip = (u) => {
    try {
      const x = new URL(u);
      x.search = x.search
        .slice(1)
        .split("&")
        .filter((p) => {
          if (!p) return false;
          try {
            return !TRK.test(decodeURIComponent(p.split("=")[0]));
          } catch (e) {
            return true;
          }
        })
        .join("&");
      return x.href;
    } catch (e) {
      return u;
    }
  };
  const inAlts = (u) => dom.alts.some((a) => a.href === u);
  const headCanon = dom.canon[0];

  // Determine the start URL: as called, without tracking parameters, or the canonical
  let here = loc,
    hereWhy = "";
  if (!inAlts(loc)) {
    const s1 = strip(loc);
    if (s1 !== loc && inAlts(s1)) {
      here = s1;
      hereWhy = "Tracking-Parameter entfernt";
    } else if (headCanon && headCanon !== loc && inAlts(headCanon)) {
      here = headCanon;
      hereWhy =
        "aufgerufene URL steht nicht im hreflang-Set, verwendet wird der Canonical der Seite";
    }
  }

  // Result tab. Must open synchronously on click, otherwise pop-up blockers stop it
  const win = window.open("", "_blank");
  if (!win) {
    alert("Pop-up wurde blockiert.");
    return;
  }
  win.document.write(
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>hreflang Cluster Check</title><style>body{font-family:sans-serif;padding:20px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:13px;vertical-align:top;overflow-wrap:anywhere}#tools{margin:8px 0;display:none}#tools button{margin-left:8px}.hide{display:none}th{background:#f4f4f4}ul{margin:0;padding-left:18px}.ok{background:#e6f4ea}.bad{background:#fce8e6}.err{background:#fff4e5}</style></head><body><h2>hreflang Cluster Check</h2><p>Start-URL: ' +
      esc(loc) +
      '</p><div id="as">' +
      (here !== loc
        ? "<p><strong>Geprüft als: " + esc(here) + "</strong> (" + esc(hereWhy) + ")</p>"
        : "") +
      '</div><div id="sum">Lade Startseite (ausgeliefertes HTML) …</div><div id="tools"><label><input type="checkbox" id="flt"> Nur Fehlerhafte und nicht Prüfbare anzeigen</label><button id="cpy">CSV in Zwischenablage</button><button id="dl">CSV herunterladen</button> <span id="msg"></span></div><table><thead><tr><th>hreflang</th><th>URL</th><th>Laden</th><th>Status</th><th>Details</th></tr></thead><tbody id="tb"></tbody></table><p><a href="https://url-spy.com/" target="_blank" rel="noopener">Täglich automatisiert Änderungen an hreflang monitoren mit URL-Spy</a></p></body></html>',
  );
  win.document.close();
  const $ = (id) => win.document.getElementById(id);
  const sum = (h) => {
    const s = $("sum");
    if (s) s.innerHTML = h;
  };
  const list = (a) => "<ul>" + a.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ul>";

  // Abort everything when the result tab is closed
  let stopped = false;
  const acs = new Set();
  const watch = setInterval(() => {
    if (win.closed) {
      stopped = true;
      acs.forEach((a) => a.abort());
      clearInterval(watch);
    }
  }, 300);

  // Fetches one URL and parses the served HTML (no JavaScript execution).
  // Retries once on HTTP 429, aborts after TO ms. <noscript> blocks are cut out before
  // DOMParser in one tokenizer-like pass (skipping comments, raw-text elements and
  // attribute values), because DOMParser parses with scripting disabled
  const load = (u, n, onRetry) => {
    if (stopped)
      return Promise.resolve({
        alts: [],
        canon: [],
        notes: [],
        noindex: null,
        redirect: null,
        error: "abgebrochen",
      });
    const ac = new AbortController();
    acs.add(ac);
    const t = setTimeout(() => ac.abort(), TO);
    return fetch(u, { credentials: "same-origin", signal: ac.signal })
      .then((r) => {
        if (r.status === 429 && !n) {
          clearTimeout(t);
          const ra = parseInt(r.headers.get("retry-after"), 10);
          const w = Math.min(isNaN(ra) ? 2 : Math.max(ra, 1), 10);
          if (onRetry) onRetry(w);
          return sleep(w * 1000).then(() => load(u, 1));
        }
        if (!r.ok)
          throw new Error(
            "HTTP " +
              r.status +
              (r.status === 429 ? " (Rate-Limit, auch beim zweiten Versuch)" : ""),
          );
        const fin0 = norm(r.url),
          ct = (r.headers.get("content-type") || "").toLowerCase(),
          xr = r.headers.get("x-robots-tag"),
          lh = r.headers.get("link");
        const coNote = (p) => {
          if (cross(r.url))
            p.notes.push(
              "X-Robots-Tag und Link-Header nicht prüfbar: Bei Cross-Origin-Abrufen sind sie nur lesbar, wenn der Server sie per Access-Control-Expose-Headers freigibt",
            );
          return p;
        };
        if (ct && !/text\/html|application\/xhtml\+xml/.test(ct)) {
          try {
            r.body && r.body.cancel();
          } catch (e) {}
          const p = info(null, r.url, xr, [], lh);
          p.nonHtml = ct.split(";")[0].trim();
          p.notes.push(
            "Kein HTML (" +
              p.nonHtml +
              "): geprüft werden nur die HTTP-Header Link und X-Robots-Tag",
          );
          p.redirect = r.redirected && fin0 !== u ? fin0 : null;
          return coNote(p);
        }
        return r.text().then((x) => {
          const fin = fin0;
          const ns = [];
          const A = "(?:\"[^\"]*\"|'[^']*'|[^'\">])*";
          const clean = x.replace(
            new RegExp(
              "<!--[\\s\\S]*?(?:-->|$)|<(script|style|title|textarea|xmp)\\b" +
                A +
                ">[\\s\\S]*?(?:<\\/\\1\\s*>|$)|<noscript\\b" +
                A +
                ">([\\s\\S]*?)<\\/noscript\\s*>|<[a-z]" +
                A +
                ">",
              "gi",
            ),
            (m, t, inner) => {
              if (inner === undefined) return m;
              ns.push(inner);
              return "<noscript></noscript>";
            },
          );
          const p = info(new DOMParser().parseFromString(clean, "text/html"), r.url, xr, ns, lh);
          p.redirect = r.redirected && fin !== u ? fin : null;
          return coNote(p);
        });
      })
      .catch((e) => ({
        alts: [],
        canon: [],
        notes: [],
        noindex: null,
        error:
          (e.name === "AbortError" ? "Timeout nach " + TO / 1000 + " s" : e.message) +
          (e instanceof TypeError
            ? cross(u)
              ? " (Cross-Origin, vermutlich CORS)"
              : " (Netzwerkfehler: z. B. Weiterleitung auf andere Domain/CORS, CSP oder Verbindungsproblem)"
            : ""),
        redirect: null,
      }))
      .finally(() => {
        clearTimeout(t);
        acs.delete(ac);
      });
  };

  // State shared by loading and evaluation
  let cluster = [],
    startAlts = [],
    jsDiff = false,
    startDom = false;
  const pages = new Map();
  const cap = (a, pre) =>
    a.length > 5
      ? a
          .slice(0, 3)
          .map((x) => pre + x)
          .concat(["… und " + (a.length - 3) + " weitere"])
      : a.map((x) => pre + x);

  // Differences between live DOM and served HTML of the start page
  const diff = (d, r) => {
    const k = (a) => a.lang + " → " + a.href;
    const dk = d.alts.map(k),
      rk = r.alts.filter((a) => a.src !== "h").map(k);
    const n = [].concat(
      cap(
        dk.filter((x) => !rk.includes(x)),
        "Nur im DOM (per JavaScript ergänzt): hreflang ",
      ),
      cap(
        rk.filter((x) => !dk.includes(x)),
        "Nur im ausgelieferten HTML (per JavaScript entfernt oder geändert): hreflang ",
      ),
    );
    if (d.canonH.join(" ") !== r.canonH.join(" "))
      n.push(
        "Canonical im DOM (" +
          (d.canonH.join(", ") || "keiner") +
          ") weicht vom ausgelieferten HTML ab (" +
          (r.canonH.join(", ") || "keiner") +
          ")",
      );
    if (d.metaNi !== r.metaNi)
      n.push("noindex per JavaScript " + (d.metaNi ? "gesetzt" : "entfernt"));
    return n;
  };

  // Evaluation once all pages are loaded:
  // 1. expected code per URL by weighted majority vote
  // 2. issues and notes per page
  // 3. table, summary, filter and CSV export
  const evaluate = () => {
    const exp = new Map();
    const tie = new Set();
    const rowsData = [];
    cluster.forEach((u) => {
      const votes = new Map();
      pages.forEach((p, k) => {
        if (p.error) return;
        const cs = codesIn(p.alts, u);
        if (!cs.length) return;
        const key = JSON.stringify(cs);
        const v = votes.get(key) || { cs, s: 0 };
        v.s += 1 + (k === u ? 0.5 : 0) + (k === here ? 0.25 : 0);
        votes.set(key, v);
      });
      const arr = [...votes.entries()].sort(
        (a, b) => b[1].s - a[1].s || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
      );
      exp.set(u, arr.length ? arr[0][1].cs : []);
      if (arr.length > 1 && arr[0][1].s === arr[1][1].s) tie.add(u);
    });
    const cnt = { ok: 0, bad: 0, err: 0 };
    const invOf = (p) => {
      const o = {};
      p.alts.forEach((a) => {
        const w = badCode(a.code);
        if (w) o[a.code] = w;
      });
      return o;
    };
    const okP = cluster.map((u) => pages.get(u)).filter((p) => p && !p.error && p.alts.length);
    let common = null;
    const whyAll = {};
    okP.forEach((p) => {
      const iv = invOf(p);
      Object.keys(iv).forEach((k) => {
        const l = k.toLowerCase();
        if (!whyAll[l]) whyAll[l] = { ks: [], w: iv[k] };
        if (!whyAll[l].ks.includes(k)) whyAll[l].ks.push(k);
      });
      const ks = Object.keys(iv).map((k) => k.toLowerCase());
      common = common === null ? ks : common.filter((k) => ks.includes(k));
    });
    if (!common || okP.length < 2) common = [];
    cluster.forEach((u, i) => {
      const p = pages.get(u);
      const iss = [];
      let st,
        nts = [];
      if (tie.has(u))
        nts.push(
          "Kein eindeutiger Mehrheitscode für diese URL (Gleichstand), angenommen: " +
            exp.get(u).join(", "),
        );
      const cd = $("cd" + i);
      if (cd) cd.textContent = exp.get(u).join(", ") || "–";
      if (p.error) {
        st = "err";
        iss.push("Seite nicht prüfbar: " + p.error);
      } else {
        if (p.redirect)
          iss.push(
            "Leitet weiter auf " +
              p.redirect +
              (twin(p.redirect, u) ? " (nur abschließender Slash ergänzt/entfernt)" : "") +
              " – hreflang-Ziele sollten direkt mit 200 antworten",
          );
        (p.bad || []).forEach((b) => iss.push(b));
        if (p.noindex)
          iss.push(
            "noindex gesetzt (" +
              p.noindex +
              ") – Seite kann im hreflang-Cluster nicht ausgespielt werden",
          );
        if (p.canon.length > 1) iss.push("Mehrere Canonicals: " + p.canon.join(", "));
        else if (p.canon.length === 1 && p.canon[0] !== u)
          iss.push(
            "Canonical zeigt auf " +
              p.canon[0] +
              (twin(p.canon[0], u) ? " (Abweichung nur beim abschließenden Slash)" : "") +
              " – hreflang sollte nur auf kanonische URLs verweisen",
          );
        nts = nts.concat(p.notes || []);
        const inv = invOf(p);
        Object.keys(inv)
          .filter((k) => !common.includes(k.toLowerCase()))
          .forEach((k) => iss.push("Ungültiger hreflang-Wert \u201e" + k + "\u201c: " + inv[k]));
        if (Object.keys(inv).some((k) => common.includes(k.toLowerCase())))
          iss.push(
            "Ungültige hreflang-Werte, die auf allen Seiten vorkommen (Details in der Zusammenfassung oben)",
          );
        const seenR = {};
        p.alts
          .filter((a) => a.relHref)
          .forEach((a) => {
            if (seenR[a.relHref]) return;
            seenR[a.relHref] = 1;
            iss.push(
              "hreflang-URL nicht vollständig angegeben: \u201e" +
                a.relHref +
                "\u201c (" +
                a.code +
                ") – Google verlangt vollständige URLs inkl. https://",
            );
          });
        const dup = {};
        p.alts.forEach((a) => {
          const k = a.lang + " → " + a.href;
          dup[k] = (dup[k] || 0) + 1;
        });
        Object.keys(dup).forEach((k) => {
          if (dup[k] > 1)
            nts.push(
              "Doppelter Eintrag: hreflang " +
                k +
                " (" +
                dup[k] +
                "×) – unschädlich, aber überflüssig",
            );
        });
        if (!p.alts.length)
          iss.push(
            p.nonHtml
              ? "Keine hreflang-Angaben im HTTP-Link-Header"
              : "Keine gültigen hreflang-Tags im <head>" + (p.fromDom ? " (DOM)" : ""),
          );
        else {
          cluster.forEach((o) => {
            const got = codesIn(p.alts, o);
            const want = exp.get(o);
            const lbl = o === u ? "Selbstreferenz" : o;
            if (!got.length) {
              const tw = p.alts.find((a) => twin(a.href, o));
              iss.push(
                (o === u
                  ? "Selbstreferenz fehlt"
                  : "Verweis fehlt: " + o + (want.length ? " (" + want.join(", ") + ")" : "")) +
                  (tw ? " – vorhanden ist nur " + tw.href + " (abweichender Slash)" : ""),
              );
              return;
            }
            if (!want.length) return;
            const miss = want.filter((c) => !got.includes(c)),
              extra = got.filter((c) => !want.includes(c));
            if (miss.length || extra.length)
              iss.push(lbl + ": Code " + got.join(", ") + ", im Cluster üblich " + want.join(", "));
          });
          p.alts
            .filter((a) => !cluster.includes(a.href))
            .forEach((a) => {
              const tw = cluster.find((c) => twin(c, a.href));
              iss.push(
                "Verweis auf URL außerhalb des Startseiten-Clusters: " +
                  a.href +
                  " (" +
                  a.lang +
                  ")" +
                  (tw ? " – im Cluster steht " + tw + " (abweichender Slash)" : ""),
              );
            });
          const byLang = {};
          p.alts.forEach((a) => {
            (byLang[a.lang] = byLang[a.lang] || new Set()).add(a.href);
          });
          Object.keys(byLang).forEach((l) => {
            if (byLang[l].size > 1)
              iss.push("Code " + l + " zeigt auf mehrere URLs: " + [...byLang[l]].join(", "));
          });
        }
        st = iss.length ? "bad" : "ok";
      }
      cnt[st]++;
      rowsData.push([
        exp.get(u).join(", "),
        u,
        u === here ? "Start" : "",
        { ok: "OK", bad: "Fehlerhaft", err: "Nicht prüfbar" }[st],
        iss.join(" | "),
        nts.join(" | "),
      ]);
      const row = $("row" + i),
        s = $("st" + i),
        d = $("dt" + i);
      if (row) row.className = st;
      if (s) s.textContent = { ok: "OK", bad: "Fehlerhaft", err: "Nicht prüfbar" }[st];
      if (d)
        d.innerHTML =
          (iss.length
            ? list(iss)
            : "Alle " +
              cluster.length +
              " Verweise korrekt (inkl. Selbstreferenz), indexierbar" +
              (p.canon.length ? ", Canonical auf sich selbst" : ", kein Canonical")) +
          (nts.length ? list(nts.map((x) => "Hinweis: " + x)) : "");
    });
    clearInterval(watch);
    const tl = $("tools");
    if (tl) {
      tl.style.display = "block";
      const csvq = (v) => {
        v = String(v);
        if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
        return '"' + v.replace(/"/g, '""') + '"';
      };
      const csv = () =>
        "\ufeff" +
        [["hreflang", "URL", "Rolle", "Status", "Probleme", "Hinweise"]]
          .concat(rowsData)
          .map((r) => r.map(csvq).join(";"))
          .join("\r\n");
      const msg = (t) => {
        const m = $("msg");
        if (m) m.textContent = t;
      };
      $("flt").addEventListener("change", (e) => {
        cluster.forEach((u, i) => {
          const r = $("row" + i);
          if (r)
            r.classList.toggle("hide", e.target.checked && r.className.split(" ").includes("ok"));
        });
      });
      $("dl").addEventListener("click", () => {
        const a = win.document.createElement("a");
        a.href = win.URL.createObjectURL(new win.Blob([csv()], { type: "text/csv;charset=utf-8" }));
        a.download = "hreflang-check-" + (location.hostname || "seite") + ".csv";
        win.document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          win.URL.revokeObjectURL(a.href);
          a.remove();
        }, 1000);
        msg("CSV erstellt.");
      });
      $("cpy").addEventListener("click", () => {
        const t = csv().slice(1);
        const fb = () => {
          const ta = win.document.createElement("textarea");
          ta.value = t;
          win.document.body.appendChild(ta);
          ta.select();
          let ok = false;
          try {
            ok = win.document.execCommand("copy");
          } catch (e) {}
          ta.remove();
          msg(
            ok
              ? "In die Zwischenablage kopiert."
              : "Kopieren nicht möglich, bitte „CSV herunterladen“ nutzen.",
          );
        };
        if (win.navigator.clipboard && win.isSecureContext)
          win.navigator.clipboard
            .writeText(t)
            .then(() => msg("In die Zwischenablage kopiert."), fb);
        else fb();
      });
    }
    const hasX = [...exp.values()].some((c) => c.includes("x-default"));
    sum(
      (jsDiff
        ? '<p class="err" style="padding:6px 8px">Die Startseite verändert hreflang, Canonical oder Robots per JavaScript (Details bei der Startseite). Geprüft wird bei allen Seiten einheitlich das ausgelieferte HTML. Google kann per JavaScript gesetzte Tags beim Rendern verarbeiten, verlässlicher sind sie im HTML.</p>'
        : "") +
        (common.length
          ? '<div class="bad" style="padding:6px 8px;margin-bottom:8px"><strong>Ungültige hreflang-Werte auf allen Seiten:</strong>' +
            list(
              common.map(
                (k) =>
                  whyAll[k].ks.map((c) => "\u201e" + c + "\u201c").join(" / ") + ": " + whyAll[k].w,
              ),
            ) +
            "</div>"
          : "") +
        "<p><strong>" +
        cluster.length +
        " Seiten im Cluster: " +
        cnt.ok +
        " OK, " +
        cnt.bad +
        " fehlerhaft, " +
        cnt.err +
        " nicht prüfbar.</strong></p>" +
        (hasX
          ? ""
          : '<p class="err" style="padding:6px 8px">Kein x-default im Cluster (von Google empfohlen, aber nicht Pflicht).</p>') +
        '<p style="color:#666;font-size:12px">Spalte hreflang = Code, den die Mehrheit der geladenen Seiten der URL zuordnet (jede Seite hat eine Stimme, +0,5 für die Selbstreferenz der URL, +0,25 für die Angabe der Startseite, die Startseite über sich selbst also 1,75; bleibt ein Gleichstand, steht ein Hinweis in der Zeile). Alle Seiten werden einheitlich aus dem ausgelieferten HTML gelesen (inkl. X-Robots-Tag-Header)' +
        (startDom ? ", Ausnahme: Startseite aus dem DOM, weil ihr HTML nicht abrufbar war" : "") +
        ". Abweichungen im DOM der Startseite stehen als Hinweis bei der Startseite. Abruf mit max. " +
        MAXP +
        " gleichzeitigen Anfragen, bei HTTP 429 ein erneuter Versuch.</p>",
    );
  };

  // Main flow: load start page, build cluster, load the rest with max. MAXP in parallel
  if (!stopped)
    load(here, 0)
      .catch((e) => ({
        alts: [],
        canon: [],
        notes: [],
        noindex: null,
        redirect: null,
        error: "Interner Fehler: " + ((e && e.message) || e),
      }))
      .then((sp) => {
        if (stopped || win.closed) {
          clearInterval(watch);
          return;
        }
        let start = sp;
        if (sp.error) {
          start = dom;
          start.notes = [
            "Ausgeliefertes HTML der Startseite nicht abrufbar (" +
              sp.error +
              "), geprüft wird ersatzweise das DOM",
          ].concat(dom.notes || []);
          startDom = true;
        } else {
          const dn = diff(dom, sp);
          jsDiff = dn.length > 0;
          start.notes = (sp.notes || []).concat(dn);
        }
        startAlts = start.alts.length ? start.alts : dom.alts;
        if (
          !sp.error &&
          sp.redirect &&
          !startAlts.some((a) => a.href === here) &&
          startAlts.some((a) => a.href === sp.redirect)
        ) {
          start.notes.unshift(
            "Die Start-URL " +
              here +
              " leitet beim Abruf weiter auf " +
              sp.redirect +
              ". Da nur das Weiterleitungsziel im hreflang-Set steht, wird dieses als Startseite geprüft.",
          );
          hereWhy =
            (hereWhy ? hereWhy + "; " : "") + "Start-URL " + here + " leitet beim Abruf weiter";
          here = sp.redirect;
          start.redirect = null;
          const as = $("as");
          if (as)
            as.innerHTML =
              "<p><strong>Geprüft als: " + esc(here) + "</strong> (" + esc(hereWhy) + ")</p>";
        }
        cluster = [...new Set([here, ...startAlts.map((a) => a.href)])];
        pages.set(here, start);
        const tb = $("tb");
        if (!startAlts.length) {
          clearInterval(watch);
          sum("Keine Prüfung möglich.");
          if (tb)
            tb.innerHTML =
              '<tr class="bad"><td colspan="5">Keine gültigen hreflang-Tags im &lt;head&gt; gefunden.' +
              (start.bad.length || start.notes.length
                ? list(start.bad.concat(start.notes.map((x) => "Hinweis: " + x)))
                : "") +
              "</td></tr>";
          return;
        }
        if (tb)
          tb.innerHTML = cluster
            .map(
              (u, i) =>
                '<tr id="row' +
                i +
                '"><td id="cd' +
                i +
                '">' +
                esc(codesIn(startAlts, u).join(", ") || "–") +
                "</td><td>" +
                (isHttp(u)
                  ? '<a href="' +
                    esc(u) +
                    '" target="_blank" rel="noopener noreferrer">' +
                    esc(u) +
                    "</a>"
                  : esc(u)) +
                (u === here ? " <strong>(Start)</strong>" : "") +
                '</td><td id="ld' +
                i +
                '">' +
                (u === here
                  ? startDom
                    ? "aus DOM"
                    : start.redirect
                      ? "Weiterleitung"
                      : "OK"
                  : "wartet …") +
                '</td><td id="st' +
                i +
                '">…</td><td id="dt' +
                i +
                '"></td></tr>',
            )
            .join("");
        let left = cluster.length - 1;
        sum("Lade " + left + " Seiten …");
        if (!left) evaluate();
        const queue = cluster.map((u, i) => [u, i]).filter((q) => q[0] !== here);
        const next = () => {
          if (stopped) return;
          const q = queue.shift();
          if (!q) return;
          const u = q[0],
            i = q[1];
          const c = $("ld" + i);
          if (c) c.textContent = "lädt …";
          (isUrl(u)
            ? load(u, 0, (w) => {
                if (c) c.textContent = "429, neuer Versuch in " + w + " s …";
              })
            : Promise.resolve({
                alts: [],
                canon: [],
                notes: [],
                noindex: null,
                redirect: null,
                error: "Ungültige URL im hreflang-Tag",
              })
          )
            .catch((e) => ({
              alts: [],
              canon: [],
              notes: [],
              noindex: null,
              redirect: null,
              error: "Interner Fehler: " + ((e && e.message) || e),
            }))
            .then((p) => {
              pages.set(u, p);
              if (c) c.textContent = p.error ? "Fehler" : p.redirect ? "Weiterleitung" : "OK";
              left--;
              sum(
                "Lade … noch " +
                  left +
                  " von " +
                  (cluster.length - 1) +
                  " Seiten (max. " +
                  MAXP +
                  " gleichzeitig)",
              );
              if (!left) evaluate();
              next();
            });
        };
        for (let k = 0; k < MAXP; k++) next();
      });
})();
