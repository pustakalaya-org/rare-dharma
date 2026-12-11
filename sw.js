/* Pustakālaya: web edition. Service worker (offline reading).
 *
 * Written into the site root by tools/site_hooks.py after every `mkdocs build`; the version below is a hash
 * of the built site, so each deploy installs a new worker and replaces the old caches.
 *
 *   pages (.html)                      the copy cached since this deploy first (the caches are per deploy, so it
 *                                      is current); otherwise network first, cached copy when offline or slow
 *   search index                       cache first (per deploy); fetched only when the reader first searches.
 *                                      A page of a book gets that book's index (<book>/search.json), the
 *                                      shelf and the other pages the titles of the whole library
 *   images, styles, scripts, fonts     cache first
 *   Google Fonts, MathJax (CDN)        kept after first use, so fonts and mathematics work offline
 *   volumes kept for offline reading   the "bjp-offline" cache, filled by assets/app.js; kept across deploys
 *   videos (.mp4, .webm, ...)          from the kept volume when there is one (answering range requests, which players make),
 *                                      otherwise straight from the network
 *   linked books (assets/remote.js)    the text of a chapter from the source's API: network first; the copy kept for
 *                                      offline reading ("pk-remote-kept", kept across deploys) or read lately when
 *                                      offline or slow. Their pictures: the kept copy first, otherwise the network
 */
"use strict";

var VERSION = "bee1050e1216";
var SHELL = ["index.html", "books.html", "about.html", "install.html", "publish.html", "offline.html", "sitemap.xml", "manifest.webmanifest", "library.json", "subjects/agriculture.html", "subjects/algebra-geometry.html", "subjects/anthropology.html", "subjects/architecture.html", "subjects/arts.html", "subjects/astronomy.html", "subjects/biography.html", "subjects/chemistry.html", "subjects/childrens-books.html", "subjects/crafts.html", "subjects/earth-environment.html", "subjects/economics.html", "subjects/education.html", "subjects/engineering.html", "subjects/epics.html", "subjects/geography.html", "subjects/history-of-education.html", "subjects/history-of-science.html", "subjects/history.html", "subjects/iks-arts.html", "subjects/iks-ayurveda.html", "subjects/iks-darsana.html", "subjects/iks-ganita.html", "subjects/iks-itihasa.html", "subjects/iks-kavya.html", "subjects/iks-mind.html", "subjects/iks-polity.html", "subjects/iks-sabda.html", "subjects/iks-science.html", "subjects/iks-traditions.html", "subjects/iks-veda.html", "subjects/iks-yoga.html", "subjects/iks.html", "subjects/index.html", "subjects/indian-history.html", "subjects/indian-languages.html", "subjects/language-literature.html", "subjects/languages.html", "subjects/law-polity.html", "subjects/literature.html", "subjects/mathematics.html", "subjects/medicine.html", "subjects/metallurgy.html", "subjects/military-history.html", "subjects/music-performance.html", "subjects/philosophy-religion.html", "subjects/philosophy.html", "subjects/poetry.html", "subjects/psychology.html", "subjects/religion.html", "subjects/sacred-texts.html", "subjects/sanskrit.html", "subjects/science.html", "subjects/social-sciences.html", "subjects/society-culture.html", "subjects/trade.html", "subjects/traditional-medicine.html", "subjects/visual-arts.html", "subjects/yoga.html", "assets/app.css", "assets/app.js", "assets/extra.css", "assets/icons/apple-touch-icon.png", "assets/icons/favicon-32.png", "assets/icons/favicon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/logo.svg", "assets/icons/maskable-512.png", "assets/images/favicon.png", "assets/javascripts/bundle.d7400e89.min.js", "assets/javascripts/workers/search.2c215733.min.js", "assets/library-data.js", "assets/mathjax.js", "assets/quiz.css", "assets/quiz.js", "assets/reader.css", "assets/reader.js", "assets/remote.css", "assets/remote.js", "assets/scans.css", "assets/scans.js", "assets/slides-deck.js", "assets/slides.css", "assets/slides.js", "assets/speak.css", "assets/speak.js", "assets/stylesheets/main.ec1eaa64.min.css", "assets/stylesheets/palette.ab4e12ef.min.css", "assets/theme.css", "assets/vendor/fonts/noto-serif-devanagari-400.woff2", "assets/vendor/fonts/noto-serif-devanagari-700.woff2", "assets/vendor/fonts/noto-serif-devanagari.OFL.txt", "assets/viz-kit.js", "assets/viz.css", "assets/viz.js"];
var BOOKS = ["rare-dharma/lib-ancient-india-history-of-ancient-india-for-1000-years-in-four-volu-text", "rare-dharma/lib-abuddhistmanualofphychologicalethicsofthefourthcenturybc-text", "rare-dharma/lib-keralalegislativeassembly-proceedings-1003124-text", "rare-dharma/lib-keralalegislativeassembly-proceedings-1302485-text", "rare-dharma/lib-dattaka-mimamsa-and-dattaka-chandrika-text", "rare-dharma/lib-mlbd-gainasutraspart20000vol-45-unse-text", "rare-dharma/lib-cup-jataka-vol-5-francis-cowell-1905-text", "rare-dharma/lib-paper-doi-10-1017-s0035869x00165736-text", "rare-dharma/lib-pointsofcontroversykathavatthu-text", "rare-dharma/lib-hibbertlectures10000unse-m7o2-text", "rare-dharma/lib-india-history-resource-107281-text", "rare-dharma/lib-india-history-resource-107619-text", "rare-dharma/lib-india-history-resource-112126-text", "rare-dharma/lib-india-history-resource-112157-text", "rare-dharma/lib-india-history-resource-112174-text", "rare-dharma/lib-india-history-resource-117498-text", "rare-dharma/lib-india-history-resource-110631-text", "rare-dharma/lib-india-history-resource-112115-text", "rare-dharma/lib-india-history-resource-112170-text", "rare-dharma/lib-india-history-resource-118392-text", "rare-dharma/lib-india-history-resource-77367-text", "rare-dharma/lib-india-history-resource-85712-text", "rare-dharma/lib-india-history-resource-89711-text", "rare-dharma/lib-india-history-resource-89712-text", "rare-dharma/lib-india-history-resource-89714-text", "rare-dharma/lib-india-history-resource-89726-text", "rare-dharma/lib-india-history-resource-94181-text", "rare-dharma/lib-india-history-resource-88863-text", "rare-dharma/lib-india-history-resource-89740-text", "rare-dharma/lib-india-history-resource-89743-text", "rare-dharma/lib-india-history-resource-89023-text", "rare-dharma/lib-14eprinciplesofh00sarvuoft-text", "rare-dharma/lib-buddhistbirthsto01daviuoft-text", "rare-dharma/lib-digestofhindulaw00westuoft-text", "rare-dharma/lib-hindulawofinheri00avinuoft-text", "rare-dharma/lib-introductiontohi00markuoft-text", "rare-dharma/lib-jainisminwestern00warriala-text", "rare-dharma/lib-lawrelatingtohin00mitruoft-text", "rare-dharma/lib-literaryremainso01golduoft-text", "rare-dharma/lib-literaryremainso02golduoft-text", "rare-dharma/lib-mahavamsagreatch00geigrich-text", "rare-dharma/lib-mahavamsaorgreat00mahciala-text", "rare-dharma/lib-notesonmodernjai00steviala-text", "rare-dharma/lib-outlinesofhistor00jolluoft-text", "rare-dharma/lib-publicadministra00banerich-text", "rare-dharma/lib-sacredbooksearly08hornuoft-text", "rare-dharma/lib-sacredbooksearly09hornuoft-text", "rare-dharma/lib-textsfrombuddhis00bealuoft-text", "rare-dharma/lib-theheartofbuddhi00unknuoft-text", "rare-dharma/lib-thesikhreligioni02macauoft-text", "rare-dharma/lib-buddhisttextsquo00edmurich-text", "rare-dharma/lib-hindoolawdefence00cochrich-text", "rare-dharma/lib-indianusagejudge00nelsrich-text", "rare-dharma/lib-lifelegendgaudam01bigauoft-text", "rare-dharma/lib-pathofpuritybein01budduoft-text", "rare-dharma/lib-principlesofhind00macnuoft-text", "rare-dharma/lib-statusofwomenini00shahrich-text", "rare-dharma/lib-storyofwethanday00gossrich-text", "rare-dharma/lib-ummaggajatakathe00yatarich-text", "rare-dharma/lib-lifelegendgaudam02bigauoft-text", "rare-dharma/lib-adigesthindulaw00colegoog-text", "rare-dharma/lib-adigesthindulaw00courgoog-text", "rare-dharma/lib-aselectionleadi00schagoog-text", "rare-dharma/lib-bombayhighcourt03judigoog-text", "rare-dharma/lib-buddhistlegends03burluoft-text", "rare-dharma/lib-hibbertlectures00daviuoft-text", "rare-dharma/lib-hindulawadoptio00sarkgoog-text", "rare-dharma/lib-hindulawmarriag00banegoog-text", "rare-dharma/lib-hindulawprincip01unkngoog-text", "rare-dharma/lib-pts-jatakatales-3720-0698-text", "rare-dharma/lib-sacredbookseast45mulluoft-text", "rare-dharma/lib-sacredbooksofthe029556mbp-text", "rare-dharma/lib-sacredlawsofarya03yajuoft-text", "rare-dharma/lib-thesikhreligio203macauoft-text", "rare-dharma/lib-amanualhindulaw00stragoog-text", "rare-dharma/lib-buddhaswayvirtu00saungoog-text", "rare-dharma/lib-buddhistlegends01burluoft-text", "rare-dharma/lib-p1minorlawbooks00jolluoft-text", "rare-dharma/lib-vyavasthchandri00sircgoog-text", "rare-dharma/lib-vyavasthdarpana00benggoog-text", "rare-dharma/lib-buddhisttextsqu00edmugoog-text", "rare-dharma/lib-buddhisttextsqu01edmugoog-text", "rare-dharma/lib-atreatiseonhind01mayngoog-text", "rare-dharma/lib-acatechismshaiv00unkngoog-text", "rare-dharma/lib-ahistoryarchite09ferggoog-text", "rare-dharma/lib-buddhistparables0000euge-text", "rare-dharma/lib-buddhistrulesfor0000unse-text", "rare-dharma/lib-dhammapadacollection01ml-text", "rare-dharma/lib-dialoguesofbuddh03unse-0-text", "rare-dharma/lib-heartofjainismth0000marg-text", "rare-dharma/lib-in-ernet-dli-2015-108472-text", "rare-dharma/lib-in-ernet-dli-2015-149593-text", "rare-dharma/lib-in-ernet-dli-2015-188920-text", "rare-dharma/lib-in-ernet-dli-2015-216412-text", "rare-dharma/lib-in-ernet-dli-2015-216426-text", "rare-dharma/lib-in-ernet-dli-2015-218020-text", "rare-dharma/lib-in-ernet-dli-2015-218178-text", "rare-dharma/lib-in-ernet-dli-2015-228428-text", "rare-dharma/lib-in-ernet-dli-2015-237148-text", "rare-dharma/lib-in-ernet-dli-2015-536399-text", "rare-dharma/lib-in-ernet-dli-2015-553497-text", "rare-dharma/lib-institutesofvish0007unse-text", "rare-dharma/lib-jatakaorstorieso0000htfr-text", "rare-dharma/lib-jatakaorstorieso0000whdr-text", "rare-dharma/lib-jatakaorstorieso0003htfr-text", "rare-dharma/lib-lecturesonorigin0000davi-text", "rare-dharma/lib-religionsofindia1921bart-text", "rare-dharma/lib-in-ernet-dli-2015-203839-text", "rare-dharma/lib-in-ernet-dli-2015-228429-text", "rare-dharma/lib-in-ernet-dli-2015-537224-text", "rare-dharma/lib-jatakaorstorieso0001prof-text", "rare-dharma/lib-in-ernet-dli-2015-188923-text", "rare-dharma/lib-in-ernet-dli-2015-333861-text", "rare-dharma/lib-samayasarathesou0008kund-text", "rare-dharma/lib-buddhistbirth00daviuoft-text", "rare-dharma/lib-earlybuddhism00davirich-text", "rare-dharma/lib-in-ernet-dli-2015-22238-text", "rare-dharma/lib-in-ernet-dli-2015-23367-text", "rare-dharma/lib-in-ernet-dli-2015-24244-text", "rare-dharma/lib-in-ernet-dli-2015-31281-text", "rare-dharma/lib-in-ernet-dli-2015-31283-text", "rare-dharma/lib-in-ernet-dli-2015-31641-text", "rare-dharma/lib-in-ernet-dli-2015-32366-text", "rare-dharma/lib-in-ernet-dli-2015-37732-text", "rare-dharma/lib-in-ernet-dli-2015-41376-text", "rare-dharma/lib-in-ernet-dli-2015-56764-text", "rare-dharma/lib-in-ernet-dli-2015-61853-text", "rare-dharma/lib-in-ernet-dli-2015-73171-text", "rare-dharma/lib-in-ernet-dli-2015-90586-text", "rare-dharma/lib-in-ernet-dli-2015-91610-text", "rare-dharma/lib-in-ernet-dli-2015-95456-text", "rare-dharma/lib-in-ernet-dli-2015-95627-text", "rare-dharma/lib-pt1sacredlawsof02bhuoft-text", "rare-dharma/lib-pt2sacredlawsof14bhuoft-text", "rare-dharma/lib-in-ernet-dli-2015-20710-text", "rare-dharma/lib-in-ernet-dli-2015-36759-text", "rare-dharma/lib-in-ernet-dli-2015-94757-text", "rare-dharma/lib-in-ernet-dli-2015-97138-text", "rare-dharma/lib-in-ernet-dli-2015-36753-text", "rare-dharma/lib-brajvaishnavahol00scot-text", "rare-dharma/lib-buddhisminindiac00hami-text", "rare-dharma/lib-chicagoprashnott00atma-text", "rare-dharma/lib-compediumofphilo00anur-text", "rare-dharma/lib-dialoguesofbuddh00davi-text", "rare-dharma/lib-dialoguesofbuddh02davi-text", "rare-dharma/lib-digestofhindulaw02west-text", "rare-dharma/lib-epitomeofjainism00naha-text", "rare-dharma/lib-esotericbuddhism00sinn-text", "rare-dharma/lib-essayslectureson02wils-text", "rare-dharma/lib-greatindianrelig00bett-text", "rare-dharma/lib-heartofjainism00stev-0-text", "rare-dharma/lib-institutesofvish00joll-text", "rare-dharma/lib-jatakaorstorieso06cowe-text", "rare-dharma/lib-jatakatalesanima00babb-text", "rare-dharma/lib-jatakatalesfranc00fran-text", "rare-dharma/lib-jatakatalesretol00babb-text", "rare-dharma/lib-lectureonreligio00wils-text", "rare-dharma/lib-lecturesonorigin00davi-text", "rare-dharma/lib-lifeorlegendofga02biga-text", "rare-dharma/lib-pointsofcontrove00mogg-text", "rare-dharma/lib-psalmsofearlybud02davi-text", "rare-dharma/lib-puggalapannatti-202003-text", "rare-dharma/lib-religiousproblem00besa-text", "rare-dharma/lib-reviewhindulawor00tela-text", "rare-dharma/lib-translationofcon00ramm-text", "rare-dharma/lib-buddhismoftibeto00wadd-text", "rare-dharma/lib-in-ernet-dli-2015-3740-text", "rare-dharma/lib-manualofmysticbe00wood-text", "rare-dharma/lib-ordinancesofmanu00manu-text", "rare-dharma/lib-mahavamsaorgreat00maha-text", "rare-dharma/lib-esotericbuddhis00sinn-text", "rare-dharma/lib-gainasutras01jacouoft-text", "rare-dharma/lib-pli-kerala-rare-13861-text", "rare-dharma/lib-treatiseonhindu00mayn-text", "rare-dharma/lib-rpacstikyasama00kund-text", "rare-dharma/lib-ordinances00burnuoft-text", "rare-dharma/lib-bub-gb-iec3yewgc-uc-text", "rare-dharma/lib-buddhismtibet00wadd-text", "rare-dharma/lib-jatakatales0000unse-text", "rare-dharma/lib-bub-gb-cvajdkbcotkc-text", "rare-dharma/lib-bub-gb-i20iaaaaqaaj-text", "rare-dharma/lib-bub-gb-xx-njorup4c-text", "rare-dharma/lib-dli-ministry-14849-text", "rare-dharma/lib-dli-ministry-16395-text", "rare-dharma/lib-dli-ministry-23333-text", "rare-dharma/lib-founder-of-jainism-text", "rare-dharma/lib-dli-ministry-10648-text", "rare-dharma/lib-gainastras0022unse-text", "rare-dharma/lib-internationalpeace-text", "rare-dharma/lib-dli-ministry-13741-text", "rare-dharma/lib-dli-ministry-13930-text", "rare-dharma/lib-hindulaw014853mbp-text", "rare-dharma/lib-dli-venugopal-794-text", "rare-dharma/lib-immortalityandjoy-text", "rare-dharma/lib-cu31924006278448-text", "rare-dharma/lib-cu31924014683878-text", "rare-dharma/lib-cu31924022953545-text", "rare-dharma/lib-cu31924022991891-text", "rare-dharma/lib-cu31924023004512-text", "rare-dharma/lib-cu31924023004546-text", "rare-dharma/lib-cu31924023005279-text", "rare-dharma/lib-cu31924023088796-text", "rare-dharma/lib-cu31924024950705-text", "rare-dharma/lib-cu31924024954483-text", "rare-dharma/lib-dli-ernet-236231-text", "rare-dharma/lib-dli-ernet-236842-text", "rare-dharma/lib-dli-ernet-237989-text", "rare-dharma/lib-dli-ernet-240463-text", "rare-dharma/lib-gainastras02jaco-text", "rare-dharma/lib-gitagospel00farq-text", "rare-dharma/lib-hymnsfaith00edmu-text", "rare-dharma/lib-sacredphilosophy-text", "rare-dharma/lib-cu31924074337852-text", "rare-dharma/lib-cu31924051433393-text", "rare-dharma/lib-dli-ernet-30488-text", "rare-dharma/lib-dli-ernet-30489-text", "rare-dharma/lib-b33520896-0002-text", "rare-dharma/lib-bwb-s0-agy-652-text", "rare-dharma/lib-bwb-s0-dsf-070-text", "rare-dharma/lib-dli-ernet-2577-text", "rare-dharma/lib-bwb-o4-blu-300-text", "rare-dharma/lib-bwb-y0-afw-924-text", "rare-dharma/lib-dli-ernet-4640-text", "rare-dharma/lib-jainpsychology-text", "rare-dharma/lib-jstor-25581703-text", "rare-dharma/lib-jstor-25581722-text", "rare-dharma/lib-biostor-280234-text", "rare-dharma/lib-bwb-c0-auu-984-text", "rare-dharma/lib-jstor-20022491-text", "rare-dharma/lib-dli-ernet-908-text", "rare-dharma/lib-jstor-3217805-text", "rare-dharma/lib-dli-ernet-583-text", "rare-dharma/lib-mn40150ucmf-1-text", "rare-dharma/lib-worldproblems-text", "rare-dharma/lib-jstor-3155588-text", "rare-dharma/lib-jstor-4169826-text", "rare-dharma/lib-jstor-4169808-text", "rare-dharma/lib-dli-csl-6271-text", "rare-dharma/lib-dli-csl-6350-text", "rare-dharma/lib-dli-csl-6481-text", "rare-dharma/lib-dli-csl-6492-text", "rare-dharma/lib-dli-csl-7260-text", "rare-dharma/lib-dli-csl-7261-text", "rare-dharma/lib-dli-csl-8606-text", "rare-dharma/lib-jstor-786053-text", "rare-dharma/lib-dli-csl-4760-text", "rare-dharma/lib-dli-csl-6010-text", "rare-dharma/lib-dli-csl-6215-text", "rare-dharma/lib-dli-csl-6840-text", "rare-dharma/lib-dli-csl-6863-text", "rare-dharma/lib-dli-csl-6867-text", "rare-dharma/lib-dli-csl-6868-text", "rare-dharma/lib-jstor-592380-text", "rare-dharma/lib-jstor-592126-text", "rare-dharma/lib-dli-csl-3720-text", "rare-dharma/lib-cihm-990754-text", "rare-dharma/lib-11541768bsb-text", "rare-dharma/lib-atmadharma-text", "rare-dharma/lib-cihm-81129-text", "rare-dharma/lib-godjainism-text", "rare-dharma/lib-ic-3039549-text", "rare-dharma/lib-b2486822x-text", "rare-dharma/lib-b30010706-text", "rare-dharma/lib-ic-240204-text", "rare-dharma/lib-ic-240345-text", "rare-dharma/lib-ic-240431-text", "rare-dharma/lib-ic-240769-text", "rare-dharma/lib-ic-240891-text", "rare-dharma/lib-ic-241304-text", "rare-dharma/lib-ic-241307-text", "rare-dharma/lib-ic-241633-text", "rare-dharma/lib-ic-241666-text", "rare-dharma/lib-ic-241723-text", "rare-dharma/lib-ic-241795-text", "rare-dharma/lib-ic-241832-text", "rare-dharma/lib-ic-241926-text", "rare-dharma/lib-ic-242032-text", "rare-dharma/lib-ic-242043-text", "rare-dharma/lib-ic-242383-text", "rare-dharma/lib-ic-242395-text", "rare-dharma/lib-ic-242398-text", "rare-dharma/lib-ic-242728-text", "rare-dharma/lib-ic-242899-text", "rare-dharma/lib-ic-242958-text", "rare-dharma/lib-ic-243129-text", "rare-dharma/lib-ic-243202-text", "rare-dharma/lib-ic-243284-text", "rare-dharma/lib-ic-243526-text", "rare-dharma/lib-ic-243785-text", "rare-dharma/lib-ic-243926-text", "rare-dharma/lib-ic-244381-text", "rare-dharma/lib-jainkings-text", "rare-dharma/lib-ic-240218-text", "rare-dharma/lib-ic-241344-text", "rare-dharma/lib-ic-241696-text", "rare-dharma/lib-ic-241715-text", "rare-dharma/lib-ic-241830-text", "rare-dharma/lib-ic-242429-text", "rare-dharma/lib-ic-242820-text", "rare-dharma/lib-ic-243568-text", "rare-dharma/lib-ic-243843-text", "rare-dharma/lib-ic-244420-text", "rare-dharma/lib-hindulaw-text", "rare-dharma/lib-hindu1-text"];                           // the books' folders, longest first
var OTHER_SHELVES = [];                 // the folders of the library's other shelves inside this scope (their own workers)

var SCOPE = self.registration.scope;               // the site root, ending in "/"
var SCOPE_PATH = new URL(SCOPE).pathname;
var PRE = "bjp-";
// a site in a subfolder of its host (https://host/reserve/) names its own caches, so that two sites of one host
// never delete each other's caches when a new edition activates
var TAG = SCOPE_PATH === "/" ? "" : SCOPE_PATH.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") + "-";
var SHELL_CACHE = PRE + TAG + "shell-" + VERSION;
var PAGES_CACHE = PRE + TAG + "pages-" + VERSION;
var STATIC_CACHE = PRE + TAG + "static-" + VERSION;
var OWN_CACHE = new RegExp("^" + PRE + TAG + "(?:shell|pages|static)-");
var EXT_CACHE = PRE + "ext";                         // fonts and MathJax: versioned URLs, kept across deploys
var KEEP_CACHE = PRE + "offline";                    // volumes kept for offline reading
var MAX_PAGES = 160, MAX_STATIC = 400, MAX_EXT = 160;
var SLOW_MS = 3500;                                  // after this, a cached page is shown while the network catches up
var STATIC_RE = /\.(css|js|mjs|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest|xml|txt)$/i;
var MATHJAX = "https://cdn.jsdelivr.net/npm/mathjax@";
var REMOTE_KEPT = "pk-remote-kept";                  // linked books kept for offline reading (written by assets/remote.js)
var REMOTE_CACHE = "pk-remote-recent", MAX_REMOTE = 80;   // the chapters of linked books read lately
var REMOTE_API = /^https:\/\/(?:[a-z-]+\.(?:wikibooks|wikisource)\.org\/w\/api\.php\?|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.xhtml$)/;
var REMOTE_IMG = /^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.(?:png|jpe?g|gif|svg|webp)$)/;

/* ------------------------------------------------------------------ install and activate */
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (p) {
      var url = SCOPE + p;
      return fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then(function (res) {
        if (!res.ok) throw new Error("precache " + p + ": " + res.status);
        return cache.put(url, res);
      });
    }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return OWN_CACHE.test(k) && k.slice(-VERSION.length - 1) !== "-" + VERSION;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  var d = event.data || {};
  if (d.type === "skip-waiting") self.skipWaiting();
  else if (d.type === "version" && event.source) event.source.postMessage({ type: "version", version: VERSION });
});

/* ------------------------------------------------------------------ helpers */
function matchIn(req, names, opts) {
  var i = 0;
  function next() {
    if (i >= names.length) return Promise.resolve(undefined);
    var name = names[i++];
    return caches.open(name).then(function (c) { return c.match(req, opts); }).then(function (r) { return r || next(); });
  }
  return next();
}

function trim(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      var extra = keys.length - max, ps = [];
      for (var i = 0; i < extra; i++) ps.push(c.delete(keys[i]));
      return Promise.all(ps);
    });
  });
}

function usable(res) { return res && (res.ok || res.type === "opaque"); }

/* the address under which a page is cached: no query, "…/" stored as "…/index.html" */
function pageKey(url) {
  var p = url.pathname;
  if (p.charAt(p.length - 1) === "/") p += "index.html";
  return url.origin + p;
}

function isPage(rel) {
  return rel === "" || /\/$/.test(rel) || /\.html$/i.test(rel);
}

/* ------------------------------------------------------------------ strategies */
function pageResponse(event, req, url) {
  var key = pageKey(url);
  return caches.open(PAGES_CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) {
    return hit || pageFromNetwork(event, req, url, key);
  }, function () { return pageFromNetwork(event, req, url, key); });
}

function pageFromNetwork(event, req, url, key) {
  var cached = function () { return matchIn(key, [PAGES_CACHE, KEEP_CACHE, SHELL_CACHE], { ignoreSearch: true }); };
  var net = fetch(req);
  // the copy is stored in the background (the event is kept alive until it is written)
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type === "basic" && !res.redirected)) return null;
    var a = res.clone(), b = res.clone();
    return Promise.all([
      caches.open(PAGES_CACHE).then(function (c) { return c.put(key, a); }).then(function () { return trim(PAGES_CACHE, MAX_PAGES); }),
      // a page of a kept volume is refreshed in place
      caches.open(KEEP_CACHE).then(function (c) { return c.match(key).then(function (old) { return old ? c.put(key, b) : null; }); })
    ]);
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () {
      cached().then(function (r) { if (r) finish(r); });
    }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || fallback(req, url)); });
    });
  });
}

/* not cached and no network: a full page load goes to the offline page; a page fetched by script fails,
   so that the theme falls back to a full page load (which then lands on the offline page) */
function fallback(req, url) {
  if (req.mode === "navigate") {
    var rel = url.pathname.indexOf(SCOPE_PATH) === 0 ? url.pathname.slice(SCOPE_PATH.length) : "";
    return Response.redirect(SCOPE + "offline.html" + (rel ? "?from=" + encodeURIComponent(rel) : ""), 302);
  }
  return Response.error();
}

function cacheFirst(event, req, store, max) {
  // the site's own style sheets and scripts are linked as assets/x.css?v=<content mark>: the copy of this edition is
  // kept under the plain name (the caches are those of this edition only)
  var own = new URL(req.url).origin === self.location.origin;
  return matchIn(req, [SHELL_CACHE, STATIC_CACHE, KEEP_CACHE, EXT_CACHE], own ? { ignoreSearch: true } : undefined).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (usable(res)) {
        var copy = res.clone();
        event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); })
          .then(function () { return trim(store, max); }).catch(function () { /* ignore */ }));
      }
      return res;
    });
  });
}

function networkFirst(event, req, store) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); }).catch(function () { /* ignore */ }));
    }
    return res;
  }, function () {
    return matchIn(req, [store, SHELL_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  });
}

function staleWhileRevalidate(event, req, store) {
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!usable(res)) return null;
    return caches.open(store).then(function (c) { return c.put(req, res.clone()); });
  }).catch(function () { /* offline: a cached copy is used */ }));
  return caches.open(store).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || net.then(function (res) { return res.clone(); }, function () { return Response.error(); });
  });
}

/* the search index for the page that asks for it: its book's, or the titles of the library */
function searchIndex(event, req) {
  var page = "";
  try {
    var ref = new URL(req.referrer);
    if (ref.origin === self.location.origin && ref.pathname.indexOf(SCOPE_PATH) === 0) page = ref.pathname.slice(SCOPE_PATH.length);
  } catch (e) { page = ""; }
  var book = null;
  for (var i = 0; i < BOOKS.length; i++) {
    if (page.indexOf(BOOKS[i] + "/") === 0) { book = BOOKS[i]; break; }
  }
  var url = SCOPE + (book ? book + "/search.json" : "search/titles.json");
  return cacheFirst(event, new Request(url, { credentials: "same-origin" }), STATIC_CACHE, MAX_STATIC);
}

/* a video of a kept volume: players ask for byte ranges, which a cached whole file must answer with 206 */
var MEDIA_RE = /\.(mp4|m4v|webm|ogv)$/i;
function mediaResponse(event, req) {
  var range = req.headers.get("range");
  return matchIn(req.url, [KEEP_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (hit) {
    if (!hit) return fetch(req);
    if (!range) return hit;
    return hit.arrayBuffer().then(function (buf) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
      var start = m && m[1] !== "" ? parseInt(m[1], 10) : 0;
      var end = m && m[2] !== "" ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
        "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1)
      } });
    });
  }, function () { return fetch(req); });
}

/* the text of a chapter of a linked book: from the source when it answers in time, else the copy on this device */
function remoteText(event, req) {
  var cached = function () { return matchIn(req.url, [REMOTE_KEPT, REMOTE_CACHE], { ignoreVary: true }); };
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type !== "opaque")) return null;
    var copy = res.clone();
    return caches.open(REMOTE_CACHE).then(function (c) { return c.put(req.url, copy); }).then(function () { return trim(REMOTE_CACHE, MAX_REMOTE); });
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () { cached().then(function (r) { if (r) finish(r); }); }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || Response.error()); });
    });
  });
}

function remoteImage(event, req) {
  return matchIn(req.url, [REMOTE_KEPT], { ignoreVary: true }).then(function (hit) { return hit || fetch(req); }, function () { return fetch(req); });
}

/* ------------------------------------------------------------------ routing */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  // "Keep for offline reading" (assets/app.js) stores its own copies: pass its requests straight through
  if (req.headers.get("X-BJP-Keep")) return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
    for (var s = 0; s < OTHER_SHELVES.length; s++) if (url.pathname.indexOf(OTHER_SHELVES[s]) === 0) return;
    var rel = url.pathname.slice(SCOPE_PATH.length);
    if (rel === "sw.js" || rel.indexOf("livereload") === 0) return;
    if (isPage(rel)) { event.respondWith(pageResponse(event, req, url)); return; }
    if (rel === "search/search_index.json") { event.respondWith(searchIndex(event, req)); return; }
    if (rel.indexOf("search/") === 0) { event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC)); return; }
    if (rel === "library.json" || rel === "sitemap.xml" || rel === "manifest.webmanifest") {
      event.respondWith(networkFirst(event, req, STATIC_CACHE));
      return;
    }
    if (MEDIA_RE.test(rel)) { event.respondWith(mediaResponse(event, req)); return; }
    if (STATIC_RE.test(rel)) event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC));
    return;
  }
  if (REMOTE_API.test(req.url)) { event.respondWith(remoteText(event, req)); return; }
  if (REMOTE_IMG.test(req.url)) { event.respondWith(remoteImage(event, req)); return; }
  if (url.hostname === "fonts.googleapis.com") event.respondWith(staleWhileRevalidate(event, req, EXT_CACHE));
  else if (url.hostname === "fonts.gstatic.com" || req.url.indexOf(MATHJAX) === 0) event.respondWith(cacheFirst(event, req, EXT_CACHE, MAX_EXT));
});
