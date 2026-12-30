/* The explorer in Italian, the default. The page is written in English; unless English is chosen this file swaps in the Italian text before app.js runs.
   A reader's choice is shared with the other pages (localStorage "falanghina-lang"), saved on a click or by ?lang=it or ?lang=en in the address. */
(function () {
  // the language choice is kept in localStorage when the browser allows it, and in the address
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } } };
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "it" || q === "en") store.set("falanghina-lang", q);
  let lang = q || store.get("falanghina-lang") || "it";
  if (lang !== "en") lang = "it";
  document.documentElement.lang = lang; // the HTML is written in English; this is the language shown
  window.CF_LANG = lang;
  const touch = matchMedia("(hover: none)").matches; // phones and tablets: there is no hover, and a tap is a touch
  window.CF_TOUCH = touch;
  const TAP = {
    tapDiamond: { en: "tap a diamond", it: "tocca un rombo" },
    TapDiamond: { en: "Tap a diamond", it: "Tocca un rombo" },
    TapCluster: { en: "Tap a cluster's name", it: "Tocca il nome di un gruppo" },
    sqTap: { en: "tap any diamond to see its own", it: "tocca un rombo per vedere il suo" },
  };

  const IT = {
    e_title: "Falanghina · I terremoti dei Campi Flegrei e il meteo",
    e_h1: "I terremoti dei Campi Flegrei e il meteo",
    e_notice: `Questo sito racconta dati pubblici. Non è un servizio di monitoraggio e non fa previsioni: le informazioni ufficiali sono quelle dell'<a href="https://www.ov.ingv.it/">Osservatorio Vesuviano</a> e della <a href="https://rischi.protezionecivile.gov.it/it/vulcanico/vulcani-italia/campi-flegrei/">Protezione Civile</a>.`,
    e_lede: "Dal 2005 alla fine del 2024 il suolo sotto Pozzuoli, poco a ovest di Napoli, si è alzato di circa 1,4 metri, e continua a salire. Questi grafici confrontano i terremoti con il meteo e mostrano dove partono le scosse più forti. Nel calendario puoi confrontare le scosse dal 2022 con la pioggia caduta ogni settimana; <span data-touch='tapDiamond'>clicca su un rombo</span> per vedere sulla mappa dove si è verificata la scossa.",
    e_back: "Torna al percorso guidato", e_nav_story: "Il racconto", e_nav_explore: "Esplora i dati", e_nav_research: "Ricerca in corso", e_nav_story_s: "Racconto", e_nav_explore_s: "Dati", e_nav_research_s: "Ricerca", e_an_rain: "pioggia", e_an_temp: "temperatura",
    e_cal_h: "Le scosse forti nel corso dell'anno",
    e_cal_knob: `Scosse di magnitudo <output id="calOut">3,0</output> o più <input type="range" id="calMag" min="2.5" max="4.5" step="0.1" value="3">`,
    e_cal_cap: "Barre blu: pioggia per settimana. Fascia: da ottobre a marzo. Le magnitudo sono quelle dell'Osservatorio Vesuviano. <span data-touch='TapDiamond'>Clicca su un rombo</span> per vedere quella scossa sulla mappa in fondo alla pagina.",
    e_sq_h: "Quanto aveva piovuto prima delle scosse forti? Faceva più caldo del solito?",
    e_sq_knob: `Periodo di confronto: <output id="sqOut">30</output> giorni <input type="range" id="sqDays" min="3" max="120" step="1" value="30">`,
    e_sq_p1: `Ogni rombo è un giorno con una scossa di magnitudo 3 o più. Per ogni data cerchiamo, nei 45 giorni prima e dopo, i giorni senza scosse di magnitudo 3 o più, e confrontiamo il periodo che la precede con lo stesso periodo prima di ciascuno di quei giorni. Puoi cambiarne la durata con il cursore. Qui sotto il confronto per <span data-fill="sqDay">uno di questi</span>; <span data-touch='sqTap'>passa il cursore su un rombo per vedere il suo</span>.`,
    e_sq_p2: `Se il tempo facesse scattare le scosse forti, i rombi si ammasserebbero a destra, in alto o in un angolo. Per caso, ogni angolo contiene circa un quarto dei <span data-fill="dayCount"></span> giorni.`,
    e_z_h: "Tre gruppi di scosse forti",
    e_year: "Anno",
    e_all: "tutti",
    e_z_read: "I terremoti formano un anello attorno al porto di Pozzuoli, e quelli forti si raccolgono in tre tratti. Il gruppo nord-est è il più attivo e il più superficiale; il gruppo ovest è il più profondo ed è cresciuto per ultimo. Tutti e tre hanno lo stesso miscuglio di scosse piccole e grandi, e nessuno risponde alla pioggia.",
    e_z_cap: "Punti: terremoti del catalogo dettagliato, che finisce a marzo 2025. Rombi: scosse di magnitudo 2,5 o più, con le magnitudo dell'Osservatorio Vesuviano, collocate dove le ha localizzate il catalogo dettagliato fino a marzo 2025 e dove le ha localizzate l'INGV dopo. Linea grigia: la costa. <span data-touch='TapCluster'>Clicca sul nome di un gruppo</span> per mostrare solo quel gruppo sulla mappa qui sotto.",
    e_dm_h: "Profondità e magnitudo",
    e_dm_read: "Ogni punto è un terremoto del catalogo dettagliato. Trascina la linea tratteggiata per dividerli per profondità.",
    e_an_h: "Pioggia e temperatura dal 1940",
    e_an_knob: `Linea scura: media su <output id="annOut">10</output> anni <input type="range" id="annYears" min="1" max="20" step="1" value="10">`,
    e_an_read: "Su scala di decenni, i terremoti sono arrivati nei periodi in cui il suolo si solleva, qui evidenziati, e ogni volta il meteo era diverso. Le barre in basso contano le scosse di magnitudo 3 o più da quando comincia il catalogo, nel 1983. La crisi del 1969-1972 è arrivata nei quattro anni di fila più piovosi della serie e in anni più freschi della media; quella attuale con pioggia vicina alla media e negli anni più caldi della serie. Il meteo non spiega quando arrivano le scosse.",
    e_ex_h: "Mappa delle scosse",
    e_cat: "Catalogo", e_cat_tan: "Dettagliato, 2022 - mar 2025", e_cat_ingv: "INGV, 2018 - 2026",
    e_cluster: "Gruppo", e_ne: "nord-est", e_e: "est", e_w: "ovest",
    e_minmag: `Magnitudo minima <output id="minMagOut">0,0</output>`,
    e_depth: `Profondità <output id="depOut">da 0 a 8 km</output>`,
    e_diam: "Mostra un rombo da magnitudo", e_s25: "2,5", e_s35: "3,5",
    e_side: "Vista laterale", e_we: "da ovest a est", e_sn: "da sud a nord",
    e_play: "Riproduci",
    e_win: "Intervallo", e_w1: "1 settimana", e_m1: "1 mese", e_m3: "3 mesi", e_y1: "1 anno",
    e_speed: "Velocità", e_slow: "lenta", e_med: "media", e_fast: "veloce",
    e_alldates: "mostra tutte le date",
    e_log: `<input type="checkbox" id="logScale" checked> scala logaritmica`,
    e_tl_cap: "Trascina sul grafico giornaliero per scegliere un periodo, poi trascina il riquadro evidenziato per muoverti nel tempo, oppure premi Riproduci.",
    e_notes_h: "Metodo e fonti",
    e_sum: "Il test statistico e tutti i risultati",
    e_n1: "Abbiamo stimato il numero di terremoti di ogni giorno tenendo conto della stagione, del giorno della settimana, dell'andamento nel tempo e delle scosse della settimana precedente. Poi abbiamo aggiunto il meteo: pioggia, temperatura, entrambe insieme, o pioggia meno evaporazione. Per capire quanto contasse la corrispondenza tra meteo e terremoti, abbiamo ripetuto ogni test sostituendo il meteo di ciascun anno con quello di un anno scelto a caso. I test riguardano tre cataloghi, le scosse superficiali, intermedie e profonde, ciascuno dei tre gruppi e il Vesuvio come controllo. Nel complesso non emerge un legame stabile tra il meteo e i terremoti. Una delle 79 righe scende sotto 0,05, la temperatura alla stazione STH (0,044); su 79 test circa quattro ci arriverebbero per puro caso, e lo stesso test senza i termini stagionali dà 0,07.",
    e_n2: "Il guadagno è quanto è migliorato il modello aggiungendo il meteo; la colonna successiva è il guadagno che il meteo di un anno a caso raggiunge il 5% delle volte. L'ultima colonna è la quota di anni a caso che hanno fatto almeno altrettanto bene; sotto 0,05 è in grassetto. Un'analisi di sensibilità, i giorni INGV con una scossa di magnitudo 2,5 o più, non è arrivata a convergenza (troppo pochi giorni per il modello) ed è esclusa.",
    e_src1: `Catalogo dettagliato: Tan, Tramelli, Gammaldi, Beroza, Ellsworth e Marzocchi (2025), <a href="https://doi.org/10.1126/science.adw9038">Science</a>, dati su <a href="https://doi.org/10.5281/zenodo.16562216">Zenodo</a> con licenza <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>: 54.319 terremoti da gennaio 2022 a marzo 2025, individuati e localizzati con il machine learning, su un'unica scala di magnitudo. 43.087 hanno una magnitudo, e sono quelli usati qui. Fino al 20 marzo 2025 i grafici in alto collocano le scosse forti dove le localizza questo catalogo, quando le elenca; le loro magnitudo sono sempre quelle dell'Osservatorio Vesuviano. Per le scosse più forti dà magnitudo più basse dell'Osservatorio Vesuviano (la 4,4 del 20 maggio 2024 vi compare come 3,5).`,
    e_src2: `Catalogo INGV: il <a href="https://webservices.ingv.it/">servizio eventi INGV</a> (<a href="https://doi.org/10.13127/ISIDE">ISIDe</a>), limitato a 8 km di profondità e 7 km da Pozzuoli. Dal 2024 riporta le magnitudo dell'Osservatorio Vesuviano, usate dai grafici in alto. Fino al 2023 le scosse più forti vi hanno la magnitudo del bollettino nazionale, circa un'unità più bassa di quella dell'Osservatorio Vesuviano (la scossa del 27 settembre 2023 è 3,1 qui e 4,2 per l'Osservatorio), quindi per il 2022 e il 2023 i grafici in alto usano il catalogo dell'Osservatorio (GOSSIP: Ricciolino, Lo Bascio ed Esposito 2024, <a href="https://doi.org/10.13127/gossip">INGV</a>). Le localizzazioni del servizio eventi sono quelle di routine, non rilocalizzate, e le scosse più recenti sono preliminari. L'INGV condivide entrambi i cataloghi con licenza <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.`,
    e_src3: `Gruppi: le scosse forti del catalogo dettagliato raggruppate per posizione (k-means con tre gruppi, la scelta che li separava meglio), poi ogni terremoto assegnato secondo la sua direzione dal porto di Pozzuoli. Costa: © contributori di <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, ODbL. Mappa: <a href="https://openfreemap.org/">OpenFreeMap</a>, © OpenMapTiles, dati da OpenStreetMap. Codice: D3 (<a href="vendor/LICENSE-d3.txt">licenza ISC</a>) e MapLibre GL JS (<a href="vendor/LICENSE-maplibre.txt">licenza BSD</a>).`,
    e_src4: `Meteo: <a href="https://open-meteo.com/">dati meteo di Open-Meteo.com</a> (Zippenfenig 2023, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) a 40,83 N, 14,12 E, dalla rianalisi ERA5 (Hersbach e altri 2020). La pioggia e la temperatura annue dal 1940 usano solo ERA5 e sono meno affidabili prima del 1979. I singoli giorni dal 2022 usano la combinazione predefinita di Open-Meteo, che dal 2017 aggiunge il modello ECMWF IFS. Contiene informazioni modificate del Copernicus Climate Change Service, 2026. Scosse per anno: magnitudo 3 o più, dal catalogo dell'Osservatorio Vesuviano da maggio 1983 e dal servizio eventi INGV dal 2024; nessuno dei due elenca scosse di magnitudo 3 o più vicino a Pozzuoli dal 1985 al 2018. Nel confronto sul meteo la temperatura è confrontata con la norma 1991-2020 di ogni giorno dell'anno.`,
    e_src5: `Periodi di sollevamento: Petrosino e altri (2021) e Vanorio e altri (2025). Sollevamento dal 2005: la stazione GPS RITE al porto di Pozzuoli (De Martino e altri 2025, <a href="https://doi.org/10.5281/zenodo.17132077">Zenodo</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), la cui serie arriva alla fine del 2024.`,
    e_src6: "Il Vesuvio è il controllo: stesso meteo, nessun sollevamento. Anche lì i test non trovano un effetto chiaro del meteo. Nei giorni con 10 mm di pioggia in più è un po' meno probabile registrare almeno una scossa (odds ratio 0,85), ma la pioggia nel suo insieme non è significativa (p = 0,087), e il modello non dice perché.",
  };
  window.CF_TESTS_IT = {
    "Detailed catalogue, days with a quake of ML 2.5 or more": "Catalogo dettagliato, giorni con una scossa di ML 2,5 o più",
    "Detailed catalogue, east zone only (300 random years)": "Catalogo dettagliato, solo zona est (300 anni a caso)",
    "Detailed catalogue, north-east zone only (300 random years)": "Catalogo dettagliato, solo zona nord-est (300 anni a caso)",
    "Detailed catalogue, quakes 1.5 to 2.5 km deep": "Catalogo dettagliato, terremoti tra 1,5 e 2,5 km di profondità",
    "Detailed catalogue, quakes 2.5 km deep or more": "Catalogo dettagliato, terremoti a 2,5 km di profondità o più",
    "Detailed catalogue, quakes of ML 0 or more per day": "Catalogo dettagliato, terremoti di ML 0 o più al giorno",
    "Detailed catalogue, quakes of ML 1.0 or more per day": "Catalogo dettagliato, terremoti di ML 1,0 o più al giorno",
    "Detailed catalogue, quakes shallower than 1.5 km": "Catalogo dettagliato, terremoti a meno di 1,5 km",
    "Detailed catalogue, west zone only (300 random years)": "Catalogo dettagliato, solo zona ovest (300 anni a caso)",
    "INGV Md 1.0 or more, trend allowed to bend every 90 days": "INGV Md 1,0 o più, tendenza libera di cambiare ogni 90 giorni",
    "INGV Md 1.0 or more, trend allowed to bend once a year": "INGV Md 1,0 o più, tendenza libera di cambiare una volta l'anno",
    "INGV, days with a quake of Md 1.0 or more": "INGV, giorni con una scossa di Md 1,0 o più",
    "INGV, quakes of Md 1.0 or more per day": "INGV, terremoti di Md 1,0 o più al giorno",
    "INGV, quakes of Md 1.5 or more per day": "INGV, terremoti di Md 1,5 o più al giorno",
    "STH station, days with any quake": "Stazione STH, giorni con almeno un terremoto",
    "STH station, days with any quake, no seasonal terms": "Stazione STH, giorni con almeno un terremoto, senza termini stagionali",
    "Vesuvius (control), days with any quake": "Vesuvio (controllo), giorni con almeno un terremoto",
  };

  function apply() {
    document.documentElement.lang = lang;
    if (lang === "it") {
      document.title = IT.e_title;
      document.querySelectorAll("[data-i18n]").forEach((el) => { const t = IT[el.dataset.i18n]; if (t !== undefined) el.innerHTML = t; });
    } else {
      document.title = "Falanghina · Campi Flegrei earthquakes and the weather";
    }
    if (touch) document.querySelectorAll("[data-touch]").forEach((el) => { const t = TAP[el.dataset.touch]; if (t) el.textContent = t[lang]; });
    document.querySelectorAll(".lang button").forEach((b) => {
      b.classList.toggle("on", b.dataset.lang === lang); b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
      b.addEventListener("click", () => { if (b.dataset.lang === lang) return; store.set("falanghina-lang", b.dataset.lang); location.href = location.pathname + "?lang=" + b.dataset.lang + location.hash; });
    });
  }
  apply();
})();
