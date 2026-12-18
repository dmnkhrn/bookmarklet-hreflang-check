// hreflang Cluster Check – readable source of the bookmarklet.
// Build the bookmarklet with:  node build.js   (writes hreflang-bookmarklet.txt)
// Only use full-line // comments here: build.js removes them and joins all lines.
(function () {

  // Settings: request timeout (ms) and max. parallel requests
  const TO = 15000,
    MAXP = 4;

  // Language of the result page: German if the browser's preferred language is German,
  // English for every other language. Can be switched on the result page.
  let lang = /^de(-|$)/i.test(
    (navigator.languages && navigator.languages[0]) || navigator.language || "",
  )
    ? "de"
    : "en";

  // Texts [German, English]. {0}, {1} … are replaced by the message arguments.
  // Arguments can be plain values or messages themselves (rendered recursively)
  const D = {
    q: ["„{0}“", "“{0}”"],
    cat: ["{0}{1}", "{0}{1}"],
    note: ["Hinweis: {0}", "Note: {0}"],
    more: ["… und {0} weitere", "… and {0} more"],
    none: ["keiner", "none"],
    popup: [
      "Pop-up wurde blockiert.",
      "The pop-up was blocked. Please allow pop-ups for this site.",
    ],
    emptyHl: ["leerer hreflang-Wert", "empty hreflang value"],
    underscore: [
      "Unterstrich statt Bindestrich (richtig wäre {0})",
      "underscore instead of hyphen (correct: {0})",
    ],
    hintLang: [
      "{0} ist kein Sprachcode (gemeint ist vermutlich {1})",
      "{0} is not a language code (probably meant: {1})",
    ],
    countryCode: [
      "{0} ist ein Länder-, kein Sprachcode – hreflang beginnt immer mit der Sprache, z. B. de-{1}",
      "{0} is a country code, not a language code – hreflang always starts with the language, e.g. de-{1}",
    ],
    notLang: ["{0} ist kein ISO-639-1-Sprachcode", "{0} is not an ISO 639-1 language code"],
    notScript: [
      "{0} ist kein ISO-15924-Schriftcode (z. B. Hant, Hans, Latn, Cyrl)",
      "{0} is not an ISO 15924 script code (e.g. Hant, Hans, Latn, Cyrl)",
    ],
    tooMany: [
      "zu viele Bestandteile (erlaubt: Sprache, optional Schrift und Region)",
      "too many subtags (allowed: language, optional script and region)",
    ],
    notRegion: [
      "{0} ist kein ISO-3166-1-Alpha-2-Regionscode{1}",
      "{0} is not an ISO 3166-1 alpha-2 region code{1}",
    ],
    regUk: [
      " (reservierter Code ohne Wirkung, für Großbritannien richtig: GB)",
      " (reserved code without effect, correct for the United Kingdom: GB)",
    ],
    regNum: [
      " (numerische Regionen unterstützt Google nicht, die Doku nennt es-419 ausdrücklich als Beispiel)",
      " (Google does not support numeric regions, its documentation names es-419 explicitly as an example)",
    ],
    noHref: ["kein href-Attribut", "no href attribute"],
    emptyHref: ["ein leeres href", "an empty href"],
    hlBody: [
      "hreflang-Tag {0}{1} steht im <body> statt im <head> und wird von Google ignoriert",
      "hreflang tag {0}{1} is in the <body> instead of the <head> and is ignored by Google",
    ],
    hlNoHref: ["hreflang-Tag {0} hat {1} und wird ignoriert", "hreflang tag {0} has {1} and is ignored"],
    hlBadUrl: [
      "hreflang-Tag {0} hat keine gültige URL ({1}) und wird ignoriert",
      "hreflang tag {0} has an invalid URL ({1}) and is ignored",
    ],
    hlNotHttp: [
      "hreflang-Tag {0} zeigt nicht auf eine http(s)-URL ({1}) und wird ignoriert",
      "hreflang tag {0} does not point to an http(s) URL ({1}) and is ignored",
    ],
    hlFrag: [
      "hreflang-Tag {0} enthält ein Fragment (#…): {1}. Google ignoriert Fragmente, verglichen wird die URL ohne Fragment",
      "hreflang tag {0} contains a fragment (#…): {1}. Google ignores fragments, the URL is compared without the fragment",
    ],
    noscript: [
      "Tag in <noscript> wird ignoriert: {0} – mit aktiviertem JavaScript (Browser, rendernder Googlebot) ist das kein Tag, sondern Text",
      "Tag inside <noscript> is ignored: {0} – with JavaScript enabled (browsers, rendering Googlebot) it is text, not a tag",
    ],
    canBody: [
      "Canonical {0} steht im <body> statt im <head> und wird von Google ignoriert",
      "Canonical {0} is in the <body> instead of the <head> and is ignored by Google",
    ],
    robBody: [
      "Meta-Robots {0} steht im <body> statt im <head> – Google erwartet es im <head>, ob es im <body> wirkt, ist nicht dokumentiert",
      "Meta robots {0} is in the <body> instead of the <head> – Google expects it in the <head>, whether it works in the <body> is not documented",
    ],
    bodyHint: [
      "Hinweis zu <body>-Fundstellen: Häufige Ursache ist ein Element, das nicht in den <head> gehört (z. B. <img>, <iframe>, <div> oder Text). Es beendet den <head> beim Parsen vorzeitig, alle folgenden Tags landen im <body>.",
      "Note on tags found in the <body>: A common cause is an element that does not belong in the <head> (e.g. <img>, <iframe>, <div> or text). It ends the <head> early during parsing, and all following tags end up in the <body>.",
    ],
    canNoHref: ["Canonical hat {0} und wird ignoriert", "Canonical has {0} and is ignored"],
    canBadUrl: [
      "Canonical hat keine gültige URL ({0}) und wird ignoriert",
      "Canonical has an invalid URL ({0}) and is ignored",
    ],
    canNotHttp: [
      "Canonical zeigt nicht auf eine http(s)-URL ({0}) und wird ignoriert",
      "Canonical does not point to an http(s) URL ({0}) and is ignored",
    ],
    canFrag: [
      "Canonical enthält ein Fragment (#…): {0}. Google ignoriert Fragmente, verglichen wird die URL ohne Fragment",
      "Canonical contains a fragment (#…): {0}. Google ignores fragments, the URL is compared without the fragment",
    ],
    xrOther: [
      "X-Robots-Tag: noindex gilt nur für {0}, nicht für Google{1}",
      "X-Robots-Tag: noindex applies to {0} only, not to Google{1}",
    ],
    xrAmb: [
      ". Nicht eindeutig: Der Browser fügt mehrere X-Robots-Tag-Header zu einem zusammen. Stammt das noindex nach „{0}:“ aus einem eigenen Header, gilt es auch für Google. Bitte die Header direkt prüfen (z. B. mit curl -I)",
      ". Ambiguous: the browser merges multiple X-Robots-Tag headers into one. If the noindex after “{0}:” comes from a separate header, it also applies to Google. Please check the headers directly (e.g. with curl -I)",
    ],
    niMeta: ["Meta-Robots", "meta robots"],
    whyTrk: ["Tracking-Parameter entfernt", "tracking parameters removed"],
    whyCanon: [
      "aufgerufene URL steht nicht im hreflang-Set, verwendet wird der Canonical der Seite",
      "the requested URL is not in the hreflang set, the page's canonical is used instead",
    ],
    whyRedir: ["Start-URL {0} leitet beim Abruf weiter", "start URL {0} redirects when fetched"],
    startUrl: ["Start-URL:", "Start URL:"],
    checkedAs: ["Geprüft als:", "Checked as:"],
    loadStart: [
      "Lade Startseite (ausgeliefertes HTML) …",
      "Loading start page (served HTML) …",
    ],
    flt: [
      "Nur Fehlerhafte und nicht Prüfbare anzeigen",
      "Show only pages with errors or not checkable",
    ],
    cpy: ["CSV in Zwischenablage", "Copy CSV to clipboard"],
    dl: ["CSV herunterladen", "Download CSV"],
    thLd: ["Laden", "Loading"],
    footer: [
      "Täglich automatisiert Änderungen an hreflang monitoren mit URL-Spy",
      "Monitor hreflang changes automatically every day with URL-Spy",
    ],
    aborted: ["abgebrochen", "aborted"],
    http: ["HTTP {0}{1}", "HTTP {0}{1}"],
    http429: [
      " (Rate-Limit, auch beim zweiten Versuch)",
      " (rate limit, also on the second attempt)",
    ],
    coNote: [
      "X-Robots-Tag und Link-Header nicht prüfbar: Bei Cross-Origin-Abrufen sind sie nur lesbar, wenn der Server sie per Access-Control-Expose-Headers freigibt",
      "X-Robots-Tag and Link headers cannot be checked: for cross-origin requests they are only readable if the server exposes them via Access-Control-Expose-Headers",
    ],
    nonHtml: [
      "Kein HTML ({0}): geprüft werden nur die HTTP-Header Link und X-Robots-Tag",
      "Not HTML ({0}): only the HTTP headers Link and X-Robots-Tag are checked",
    ],
    timeout: ["Timeout nach {0} s", "Timeout after {0} s"],
    eCors: [" (Cross-Origin, vermutlich CORS)", " (cross-origin, probably CORS)"],
    eNet: [
      " (Netzwerkfehler: z. B. Weiterleitung auf andere Domain/CORS, CSP oder Verbindungsproblem)",
      " (network error: e.g. redirect to another domain/CORS, CSP or connection problem)",
    ],
    internal: ["Interner Fehler: {0}", "Internal error: {0}"],
    domOnly: [
      "Nur im DOM (per JavaScript ergänzt): hreflang {0}",
      "Only in the DOM (added via JavaScript): hreflang {0}",
    ],
    htmlOnly: [
      "Nur im ausgelieferten HTML (per JavaScript entfernt oder geändert): hreflang {0}",
      "Only in the served HTML (removed or changed via JavaScript): hreflang {0}",
    ],
    canonDom: [
      "Canonical im DOM ({0}) weicht vom ausgelieferten HTML ab ({1})",
      "Canonical in the DOM ({0}) differs from the served HTML ({1})",
    ],
    niJsSet: ["noindex per JavaScript gesetzt", "noindex set via JavaScript"],
    niJsDel: ["noindex per JavaScript entfernt", "noindex removed via JavaScript"],
    tie: [
      "Kein eindeutiger Mehrheitscode für diese URL (Gleichstand), angenommen: {0}",
      "No clear majority code for this URL (tie), assumed: {0}",
    ],
    notCheckable: ["Seite nicht prüfbar: {0}", "Page not checkable: {0}"],
    redir: [
      "Leitet weiter auf {0}{1} – hreflang-Ziele sollten direkt mit 200 antworten",
      "Redirects to {0}{1} – hreflang targets should respond with 200 directly",
    ],
    slashOnly: [
      " (nur abschließender Slash ergänzt/entfernt)",
      " (only the trailing slash was added/removed)",
    ],
    noindexSet: [
      "noindex gesetzt ({0}) – Seite kann im hreflang-Cluster nicht ausgespielt werden",
      "noindex set ({0}) – the page cannot be served as part of the hreflang cluster",
    ],
    multiCanon: ["Mehrere Canonicals: {0}", "Multiple canonicals: {0}"],
    canonOther: [
      "Canonical zeigt auf {0}{1} – hreflang sollte nur auf kanonische URLs verweisen",
      "Canonical points to {0}{1} – hreflang should only reference canonical URLs",
    ],
    slashDiff: [
      " (Abweichung nur beim abschließenden Slash)",
      " (differs only in the trailing slash)",
    ],
    invCode: ["Ungültiger hreflang-Wert {0}: {1}", "Invalid hreflang value {0}: {1}"],
    invCommon: [
      "Ungültige hreflang-Werte, die auf allen Seiten vorkommen (Details in der Zusammenfassung oben)",
      "Invalid hreflang values that appear on all pages (details in the summary above)",
    ],
    relUrl: [
      "hreflang-URL nicht vollständig angegeben: {0} ({1}) – Google verlangt vollständige URLs inkl. https://",
      "hreflang URL is not fully qualified: {0} ({1}) – Google requires fully qualified URLs including https://",
    ],
    dupEntry: [
      "Doppelter Eintrag: hreflang {0} ({1}×) – unschädlich, aber überflüssig",
      "Duplicate entry: hreflang {0} ({1}×) – harmless but redundant",
    ],
    noLinkHdr: [
      "Keine hreflang-Angaben im HTTP-Link-Header",
      "No hreflang annotations in the HTTP Link header",
    ],
    noTags: ["Keine gültigen hreflang-Tags im <head>{0}", "No valid hreflang tags in the <head>{0}"],
    selfMissing: ["Selbstreferenz fehlt", "Self-reference missing"],
    refMissing: ["Verweis fehlt: {0}{1}", "Missing reference: {0}{1}"],
    onlyTwin: [
      " – vorhanden ist nur {0} (abweichender Slash)",
      " – only {0} is present (different trailing slash)",
    ],
    selfRef: ["Selbstreferenz", "Self-reference"],
    codeDiff: ["{0}: Code {1}, im Cluster üblich {2}", "{0}: code {1}, the cluster uses {2}"],
    outside: [
      "Verweis auf URL außerhalb des Startseiten-Clusters: {0} ({1}){2}",
      "Reference to a URL outside the start page's cluster: {0} ({1}){2}",
    ],
    inTwin: [
      " – im Cluster steht {0} (abweichender Slash)",
      " – the cluster contains {0} (different trailing slash)",
    ],
    multiUrl: ["Code {0} zeigt auf mehrere URLs: {1}", "Code {0} points to multiple URLs: {1}"],
    stok: ["OK", "OK"],
    stbad: ["Fehlerhaft", "Errors"],
    sterr: ["Nicht prüfbar", "Not checkable"],
    allOk: [
      "Alle {0} Verweise korrekt (inkl. Selbstreferenz), indexierbar{1}",
      "All {0} references correct (incl. self-reference), indexable{1}",
    ],
    selfCanon: [", Canonical auf sich selbst", ", self-referencing canonical"],
    noCanon: [", kein Canonical", ", no canonical"],
    csvH: [
      "hreflang;URL;Rolle;Status;Probleme;Hinweise",
      "hreflang;URL;Role;Status;Issues;Notes",
    ],
    csvDone: ["CSV erstellt.", "CSV created."],
    copied: ["In die Zwischenablage kopiert.", "Copied to clipboard."],
    noCopy: [
      "Kopieren nicht möglich, bitte „CSV herunterladen“ nutzen.",
      "Copying is not possible, please use “Download CSV”.",
    ],
    jsDiff: [
      "Die Startseite verändert hreflang, Canonical oder Robots per JavaScript (Details bei der Startseite). Geprüft wird bei allen Seiten einheitlich das ausgelieferte HTML. Google kann per JavaScript gesetzte Tags beim Rendern verarbeiten, verlässlicher sind sie im HTML.",
      "The start page changes hreflang, canonical or robots via JavaScript (details at the start page). All pages are checked uniformly from the served HTML. Google can process tags set via JavaScript when rendering, but they are more reliable in the HTML.",
    ],
    invAll: ["Ungültige hreflang-Werte auf allen Seiten:", "Invalid hreflang values on all pages:"],
    count: [
      "{0} Seiten im Cluster: {1} OK, {2} fehlerhaft, {3} nicht prüfbar.",
      "{0} pages in the cluster: {1} OK, {2} with errors, {3} not checkable.",
    ],
    noXdef: [
      "Kein x-default im Cluster (von Google empfohlen, aber nicht Pflicht).",
      "No x-default in the cluster (recommended by Google, but not required).",
    ],
    explain: [
      "Spalte hreflang = Code, den die Mehrheit der geladenen Seiten der URL zuordnet (jede Seite hat eine Stimme, +0,5 für die Selbstreferenz der URL, +0,25 für die Angabe der Startseite, die Startseite über sich selbst also 1,75; bleibt ein Gleichstand, steht ein Hinweis in der Zeile). Alle Seiten werden einheitlich aus dem ausgelieferten HTML gelesen (inkl. X-Robots-Tag-Header){0}. Abweichungen im DOM der Startseite stehen als Hinweis bei der Startseite. Abruf mit max. {1} gleichzeitigen Anfragen, bei HTTP 429 ein erneuter Versuch.",
      "Column hreflang = the code the majority of loaded pages assigns to the URL (each page has one vote, +0.5 for the URL's self-reference, +0.25 for the start page's annotation, so the start page about itself counts 1.75; if a tie remains, the row shows a note). All pages are read uniformly from the served HTML (incl. X-Robots-Tag header){0}. Differences in the start page's DOM are shown as notes at the start page. Fetched with max. {1} concurrent requests, one retry on HTTP 429.",
    ],
    explDom: [
      ", Ausnahme: Startseite aus dem DOM, weil ihr HTML nicht abrufbar war",
      ", except the start page, read from the DOM because its HTML could not be fetched",
    ],
    domFallback: [
      "Ausgeliefertes HTML der Startseite nicht abrufbar ({0}), geprüft wird ersatzweise das DOM",
      "Served HTML of the start page could not be fetched ({0}), the DOM is checked instead",
    ],
    startRedir: [
      "Die Start-URL {0} leitet beim Abruf weiter auf {1}. Da nur das Weiterleitungsziel im hreflang-Set steht, wird dieses als Startseite geprüft.",
      "The start URL {0} redirects to {1} when fetched. Since only the redirect target is in the hreflang set, it is checked as the start page.",
    ],
    noCheck: ["Keine Prüfung möglich.", "No check possible."],
    noTagsFound: [
      "Keine gültigen hreflang-Tags im <head> gefunden.",
      "No valid hreflang tags found in the <head>.",
    ],
    ldDom: ["aus DOM", "from DOM"],
    ldRedir: ["Weiterleitung", "Redirect"],
    ldOk: ["OK", "OK"],
    ldWait: ["wartet …", "waiting …"],
    ldLoad: ["lädt …", "loading …"],
    ldRetry: ["429, neuer Versuch in {0} s …", "429, retrying in {0} s …"],
    ldErr: ["Fehler", "Error"],
    badHlUrl: ["Ungültige URL im hreflang-Tag", "Invalid URL in hreflang tag"],
    loadN: ["Lade {0} Seiten …", "Loading {0} pages …"],
    loadLeft: [
      "Lade … noch {0} von {1} Seiten (max. {2} gleichzeitig)",
      "Loading … {0} of {1} pages left (max. {2} at a time)",
    ],
  };

  // Messages are stored as {k, a} and rendered in the current language only when shown,
  // so the language can be switched after the check
  const m = (k, ...a) => ({ k, a });
  const R = (x) =>
    x && x.k
      ? D[x.k][lang === "de" ? 0 : 1].replace(/\{(\d)\}/g, (s, i) => R(x.a[i]))
      : x == null
        ? ""
        : String(x);
  const E = (t) => {
    const e = new Error();
    e.t = t;
    return e;
  };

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
    if (c === "") return m("emptyHl");
    const l = c.toLowerCase();
    if (l === "x-default") return null;
    if (c.includes("_")) return m("underscore", m("q", c.replace(/_/g, "-")));
    const p = l.split("-");
    const lg = p[0];
    if (!L1.has(lg))
      return HINT[lg]
        ? m("hintLang", m("q", lg), m("q", HINT[lg]))
        : R2.has(lg)
          ? m("countryCode", m("q", lg), lg.toUpperCase())
          : m("notLang", m("q", lg));
    let r = p.slice(1);
    if (r.length && /^[a-z]{4}$/.test(r[0])) {
      if (!S4.has(r[0])) return m("notScript", m("q", r[0][0].toUpperCase() + r[0].slice(1)));
      r = r.slice(1);
    }
    if (r.length > 1) return m("tooMany");
    if (r.length && !R2.has(r[0]))
      return m(
        "notRegion",
        m("q", r[0].toUpperCase()),
        r[0] === "uk" ? m("regUk") : /^\d{3}$/.test(r[0]) ? m("regNum") : "",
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
        const mt = /^\s*<([^>]*)>(.*)$/.exec(x);
        if (!mt) return null;
        const pr = {};
        mt[2].split(";").forEach((q) => {
          const kv = /^\s*([a-z-]+)\s*=\s*"?([^"]*)"?\s*$/i.exec(q);
          if (kv) pr[kv[1].toLowerCase()] = kv[2];
        });
        return { href: mt[1], rel: (pr.rel || "").toLowerCase().split(/\s+/), hl: pr.hreflang };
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
      const mt = /^([a-z0-9_.-]+)\s*:\s*(.*)$/i.exec(t);
      if (
        mt &&
        !/^(unavailable_after|max-snippet|max-image-preview|max-video-preview)$/i.test(mt[1])
      ) {
        ua = mt[1].toLowerCase();
        t = mt[2].trim();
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
          if (bad) bad.push(m("hlBody", lang, h ? " (" + short(h.trim()) + ")" : ""));
          return null;
        }
        if (h === null || !h.trim()) {
          if (bad) bad.push(m("hlNoHref", lang, m(h === null ? "noHref" : "emptyHref")));
          return null;
        }
        let pr = "";
        if (badUrl(h, base)) {
          if (bad) bad.push(m("hlBadUrl", lang, short(h.trim())));
          return null;
        }
        pr = new URL(h, base || location.href).protocol;
        if (!/^https?:$/.test(pr)) {
          if (bad) bad.push(m("hlNotHttp", lang, short(h.trim())));
          return null;
        }
        if (notes && h.includes("#")) notes.push(m("hlFrag", lang, short(h.trim())));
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
          .forEach((x) => bad.push(m("noscript", short(x)))),
      );
      const NI = /noindex|\bnone\b/;
      const metas = [
        ...root.querySelectorAll('meta[name="robots" i],meta[name="googlebot" i]'),
      ].map((el) => ({ h: inHead(el), c: (el.getAttribute("content") || "").toLowerCase() }));
      const cl = [...root.querySelectorAll('link[rel~="canonical" i]')];
      alts = parse(root, base, bad, notes);
      cl.filter((el) => !inHead(el)).forEach((el) =>
        bad.push(m("canBody", short((el.getAttribute("href") || "").trim()))),
      );
      metas
        .filter((x) => !x.h && NI.test(x.c))
        .forEach((x) => bad.push(m("robBody", m("q", short(x.c)))));
      if (
        [
          ...root.querySelectorAll(
            'link[rel~="alternate" i][hreflang],link[rel~="canonical" i],meta[name="robots" i],meta[name="googlebot" i]',
          ),
        ].some((el) => !inHead(el))
      )
        bad.push(m("bodyHint"));
      metaNi = metas.some((x) => x.h && NI.test(x.c));
      canonH = [
        ...new Set(
          cl
            .filter(inHead)
            .map((el) => {
              const h = el.getAttribute("href");
              if (h === null || !h.trim()) {
                bad.push(m("canNoHref", m(h === null ? "noHref" : "emptyHref")));
                return null;
              }
              if (badUrl(h, base)) {
                bad.push(m("canBadUrl", short(h.trim())));
                return null;
              }
              if (!isHttp(norm(h, base))) {
                bad.push(m("canNotHttp", short(h.trim())));
                return null;
              }
              if (h.includes("#")) notes.push(m("canFrag", short(h.trim())));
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
    xg.other.forEach((b) => notes.push(m("xrOther", b, xg.amb.includes(b) ? m("xrAmb", b) : "")));
    return {
      bad,
      notes,
      alts,
      metaNi,
      canonH,
      canon,
      noindex: metaNi ? m("niMeta") : xg.google ? "X-Robots-Tag" : null,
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

  // Determine the start URL: as called, without tracking parameters, or the canonical.
  // why = reasons (messages) why the checked URL differs from the called one
  let here = loc;
  const why = [];
  if (!inAlts(loc)) {
    const s1 = strip(loc);
    if (s1 !== loc && inAlts(s1)) {
      here = s1;
      why.push(m("whyTrk"));
    } else if (headCanon && headCanon !== loc && inAlts(headCanon)) {
      here = headCanon;
      why.push(m("whyCanon"));
    }
  }

  // Result tab. Must open synchronously on click, otherwise pop-up blockers stop it
  const win = window.open("", "_blank");
  if (!win) {
    alert(R(m("popup")));
    return;
  }
  win.document.write(
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>hreflang Cluster Check</title><style>body{font-family:sans-serif;padding:20px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:13px;vertical-align:top;overflow-wrap:anywhere}#tools{margin:8px 0;display:none}#tools button{margin-left:8px}.hide{display:none}th{background:#f4f4f4}ul{margin:0;padding-left:18px}.ok{background:#e6f4ea}.bad{background:#fce8e6}.err{background:#fff4e5}#lng{float:right}#lng button{margin-left:4px;cursor:pointer}#lng button[disabled]{font-weight:bold;cursor:default}</style></head><body><div id="lng"><button id="l-de" lang="de">DE</button><button id="l-en" lang="en">EN</button></div><h2>hreflang Cluster Check</h2><p><span id="t-su"></span> ' +
      esc(loc) +
      '</p><div id="as"></div><div id="sum"></div><div id="tools"><label><input type="checkbox" id="flt"> <span id="t-flt"></span></label><button id="cpy"></button><button id="dl"></button> <span id="msg"></span></div><table><thead><tr><th>hreflang</th><th>URL</th><th id="t-ld"></th><th>Status</th><th>Details</th></tr></thead><tbody id="tb"></tbody></table><p><a id="t-ft" href="https://url-spy.com/" target="_blank" rel="noopener"></a></p></body></html>',
  );
  win.document.close();
  const $ = (id) => win.document.getElementById(id);

  // Language-dependent parts of the result page: every element is registered with a
  // function that returns its HTML, so a language switch can render all of them again
  const views = new Map();
  const show = (id, f) => {
    views.set(id, f);
    const e = $(id);
    if (e) e.innerHTML = f();
  };
  const showM = (id, x) => show(id, () => esc(R(x)));
  const list = (a) => "<ul>" + a.map((t) => "<li>" + esc(R(t)) + "</li>").join("") + "</ul>";
  const sum = (f) => show("sum", f);
  const setLang = (l) => {
    lang = l;
    win.document.documentElement.lang = l;
    ["de", "en"].forEach((x) => {
      const b = $("l-" + x);
      if (b) b.disabled = x === l;
    });
    views.forEach((f, id) => {
      const e = $(id);
      if (e) e.innerHTML = f();
    });
  };
  ["de", "en"].forEach((x) => {
    const b = $("l-" + x);
    if (b) b.addEventListener("click", () => setLang(x));
  });
  [
    ["t-su", "startUrl"],
    ["t-flt", "flt"],
    ["cpy", "cpy"],
    ["dl", "dl"],
    ["t-ld", "thLd"],
    ["t-ft", "footer"],
  ].forEach((v) => showM(v[0], m(v[1])));
  const asView = () =>
    here !== loc
      ? "<p><strong>" +
        esc(R(m("checkedAs"))) +
        " " +
        esc(here) +
        "</strong> (" +
        esc(why.map(R).join("; ")) +
        ")</p>"
      : "";
  show("as", asView);
  showM("sum", m("loadStart"));
  setLang(lang);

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
        error: m("aborted"),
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
        if (!r.ok) throw E(m("http", r.status, r.status === 429 ? m("http429") : ""));
        const fin0 = norm(r.url),
          ct = (r.headers.get("content-type") || "").toLowerCase(),
          xr = r.headers.get("x-robots-tag"),
          lh = r.headers.get("link");
        const coNote = (p) => {
          if (cross(r.url)) p.notes.push(m("coNote"));
          return p;
        };
        if (ct && !/text\/html|application\/xhtml\+xml/.test(ct)) {
          try {
            r.body && r.body.cancel();
          } catch (e) {}
          const p = info(null, r.url, xr, [], lh);
          p.nonHtml = ct.split(";")[0].trim();
          p.notes.push(m("nonHtml", p.nonHtml));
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
            (mt, t, inner) => {
              if (inner === undefined) return mt;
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
        error: m(
          "cat",
          e.t || (e.name === "AbortError" ? m("timeout", TO / 1000) : e.message),
          e instanceof TypeError ? m(cross(u) ? "eCors" : "eNet") : "",
        ),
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
  const cap = (a, k) =>
    a.length > 5
      ? a
          .slice(0, 3)
          .map((x) => m(k, x))
          .concat([m("more", a.length - 3)])
      : a.map((x) => m(k, x));

  // Differences between live DOM and served HTML of the start page
  const diff = (d, r) => {
    const k = (a) => a.lang + " → " + a.href;
    const dk = d.alts.map(k),
      rk = r.alts.filter((a) => a.src !== "h").map(k);
    const n = [].concat(
      cap(
        dk.filter((x) => !rk.includes(x)),
        "domOnly",
      ),
      cap(
        rk.filter((x) => !dk.includes(x)),
        "htmlOnly",
      ),
    );
    if (d.canonH.join(" ") !== r.canonH.join(" "))
      n.push(m("canonDom", d.canonH.join(", ") || m("none"), r.canonH.join(", ") || m("none")));
    if (d.metaNi !== r.metaNi) n.push(m(d.metaNi ? "niJsSet" : "niJsDel"));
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
      if (tie.has(u)) nts.push(m("tie", exp.get(u).join(", ")));
      const cd = $("cd" + i);
      if (cd) cd.textContent = exp.get(u).join(", ") || "–";
      if (p.error) {
        st = "err";
        iss.push(m("notCheckable", p.error));
      } else {
        if (p.redirect)
          iss.push(m("redir", p.redirect, twin(p.redirect, u) ? m("slashOnly") : ""));
        (p.bad || []).forEach((b) => iss.push(b));
        if (p.noindex) iss.push(m("noindexSet", p.noindex));
        if (p.canon.length > 1) iss.push(m("multiCanon", p.canon.join(", ")));
        else if (p.canon.length === 1 && p.canon[0] !== u)
          iss.push(m("canonOther", p.canon[0], twin(p.canon[0], u) ? m("slashDiff") : ""));
        nts = nts.concat(p.notes || []);
        const inv = invOf(p);
        Object.keys(inv)
          .filter((k) => !common.includes(k.toLowerCase()))
          .forEach((k) => iss.push(m("invCode", m("q", k), inv[k])));
        if (Object.keys(inv).some((k) => common.includes(k.toLowerCase())))
          iss.push(m("invCommon"));
        const seenR = {};
        p.alts
          .filter((a) => a.relHref)
          .forEach((a) => {
            if (seenR[a.relHref]) return;
            seenR[a.relHref] = 1;
            iss.push(m("relUrl", m("q", a.relHref), a.code));
          });
        const dup = {};
        p.alts.forEach((a) => {
          const k = a.lang + " → " + a.href;
          dup[k] = (dup[k] || 0) + 1;
        });
        Object.keys(dup).forEach((k) => {
          if (dup[k] > 1) nts.push(m("dupEntry", k, dup[k]));
        });
        if (!p.alts.length)
          iss.push(p.nonHtml ? m("noLinkHdr") : m("noTags", p.fromDom ? " (DOM)" : ""));
        else {
          cluster.forEach((o) => {
            const got = codesIn(p.alts, o);
            const want = exp.get(o);
            const lbl = o === u ? m("selfRef") : o;
            if (!got.length) {
              const tw = p.alts.find((a) => twin(a.href, o));
              iss.push(
                m(
                  "cat",
                  o === u
                    ? m("selfMissing")
                    : m("refMissing", o, want.length ? " (" + want.join(", ") + ")" : ""),
                  tw ? m("onlyTwin", tw.href) : "",
                ),
              );
              return;
            }
            if (!want.length) return;
            const miss = want.filter((c) => !got.includes(c)),
              extra = got.filter((c) => !want.includes(c));
            if (miss.length || extra.length)
              iss.push(m("codeDiff", lbl, got.join(", "), want.join(", ")));
          });
          p.alts
            .filter((a) => !cluster.includes(a.href))
            .forEach((a) => {
              const tw = cluster.find((c) => twin(c, a.href));
              iss.push(m("outside", a.href, a.lang, tw ? m("inTwin", tw) : ""));
            });
          const byLang = {};
          p.alts.forEach((a) => {
            (byLang[a.lang] = byLang[a.lang] || new Set()).add(a.href);
          });
          Object.keys(byLang).forEach((l) => {
            if (byLang[l].size > 1) iss.push(m("multiUrl", l, [...byLang[l]].join(", ")));
          });
        }
        st = iss.length ? "bad" : "ok";
      }
      cnt[st]++;
      rowsData.push([
        exp.get(u).join(", "),
        u,
        u === here ? "Start" : "",
        m("st" + st),
        iss,
        nts,
      ]);
      const row = $("row" + i);
      if (row) row.className = st;
      showM("st" + i, m("st" + st));
      const allOk = m("allOk", cluster.length, m(p.canon.length ? "selfCanon" : "noCanon"));
      show(
        "dt" + i,
        () =>
          (iss.length ? list(iss) : esc(R(allOk))) +
          (nts.length ? list(nts.map((x) => m("note", x))) : ""),
      );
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
        [R(m("csvH")).split(";")]
          .concat(
            rowsData.map((r) => r.map((x) => (Array.isArray(x) ? x.map(R).join(" | ") : R(x)))),
          )
          .map((r) => r.map(csvq).join(";"))
          .join("\r\n");
      const msg = (k) => showM("msg", m(k));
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
        a.download = "hreflang-check-" + (location.hostname || "page") + ".csv";
        win.document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          win.URL.revokeObjectURL(a.href);
          a.remove();
        }, 1000);
        msg("csvDone");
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
          msg(ok ? "copied" : "noCopy");
        };
        if (win.navigator.clipboard && win.isSecureContext)
          win.navigator.clipboard.writeText(t).then(() => msg("copied"), fb);
        else fb();
      });
    }
    const hasX = [...exp.values()].some((c) => c.includes("x-default"));
    sum(
      () =>
        (jsDiff
          ? '<p class="err" style="padding:6px 8px">' + esc(R(m("jsDiff"))) + "</p>"
          : "") +
        (common.length
          ? '<div class="bad" style="padding:6px 8px;margin-bottom:8px"><strong>' +
            esc(R(m("invAll"))) +
            "</strong>" +
            list(
              common.map(
                (k) =>
                  whyAll[k].ks.map((c) => R(m("q", c))).join(" / ") + ": " + R(whyAll[k].w),
              ),
            ) +
            "</div>"
          : "") +
        "<p><strong>" +
        esc(R(m("count", cluster.length, cnt.ok, cnt.bad, cnt.err))) +
        "</strong></p>" +
        (hasX ? "" : '<p class="err" style="padding:6px 8px">' + esc(R(m("noXdef"))) + "</p>") +
        '<p style="color:#666;font-size:12px">' +
        esc(R(m("explain", startDom ? m("explDom") : "", MAXP))) +
        "</p>",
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
        error: m("internal", (e && e.message) || e),
      }))
      .then((sp) => {
        if (stopped || win.closed) {
          clearInterval(watch);
          return;
        }
        let start = sp;
        if (sp.error) {
          start = dom;
          start.notes = [m("domFallback", sp.error)].concat(dom.notes || []);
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
          start.notes.unshift(m("startRedir", here, sp.redirect));
          why.push(m("whyRedir", here));
          here = sp.redirect;
          start.redirect = null;
          show("as", asView);
        }
        cluster = [...new Set([here, ...startAlts.map((a) => a.href)])];
        pages.set(here, start);
        const tb = $("tb");
        if (!startAlts.length) {
          clearInterval(watch);
          showM("sum", m("noCheck"));
          if (tb)
            show(
              "tb",
              () =>
                '<tr class="bad"><td colspan="5">' +
                esc(R(m("noTagsFound"))) +
                (start.bad.length || start.notes.length
                  ? list(start.bad.concat(start.notes.map((x) => m("note", x))))
                  : "") +
                "</td></tr>",
            );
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
                '"></td><td id="st' +
                i +
                '">…</td><td id="dt' +
                i +
                '"></td></tr>',
            )
            .join("");
        cluster.forEach((u, i) =>
          showM(
            "ld" + i,
            m(u === here ? (startDom ? "ldDom" : start.redirect ? "ldRedir" : "ldOk") : "ldWait"),
          ),
        );
        let left = cluster.length - 1;
        showM("sum", m("loadN", left));
        if (!left) evaluate();
        const queue = cluster.map((u, i) => [u, i]).filter((q) => q[0] !== here);
        const next = () => {
          if (stopped) return;
          const q = queue.shift();
          if (!q) return;
          const u = q[0],
            i = q[1];
          showM("ld" + i, m("ldLoad"));
          (isUrl(u)
            ? load(u, 0, (w) => showM("ld" + i, m("ldRetry", w)))
            : Promise.resolve({
                alts: [],
                canon: [],
                notes: [],
                noindex: null,
                redirect: null,
                error: m("badHlUrl"),
              })
          )
            .catch((e) => ({
              alts: [],
              canon: [],
              notes: [],
              noindex: null,
              redirect: null,
              error: m("internal", (e && e.message) || e),
            }))
            .then((p) => {
              pages.set(u, p);
              showM("ld" + i, m(p.error ? "ldErr" : p.redirect ? "ldRedir" : "ldOk"));
              left--;
              showM("sum", m("loadLeft", left, cluster.length - 1, MAXP));
              if (!left) evaluate();
              next();
            });
        };
        for (let k = 0; k < MAXP; k++) next();
      });
})();
