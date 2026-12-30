/* Every word of the story, in English and Italian. Cards may hold <b data-fill="key"></b> slots that story.js fills with numbers. */
window.STORY_TEXT = {
  en: {
    title: "Falanghina · Where do earthquakes occur at Campi Flegrei?",
    h1: "Where do earthquakes occur at Campi Flegrei?",
    lede: "At Pozzuoli harbour, just west of Naples, the ground rose about 1.4 metres from 2005 to the end of 2024, and it is still rising. On the map, thousands of earthquakes trace a ring around the harbour, with few in the middle. Scroll to move through the story, and hover over a dot or a diamond to see that quake.",
    ledeTouch: "At Pozzuoli harbour, just west of Naples, the ground rose about 1.4 metres from 2005 to the end of 2024, and it is still rising. On the map, thousands of earthquakes trace a ring around the harbour, with few in the middle. Scroll to move through the story, and tap a dot or a diamond to see that quake. To jump to a chapter, tap Contents at the top.",
    ledeTouchWide: "At Pozzuoli harbour, just west of Naples, the ground rose about 1.4 metres from 2005 to the end of 2024, and it is still rising. On the map, thousands of earthquakes trace a ring around the harbour, with few in the middle. Scroll to move through the story, and tap a dot or a diamond to see that quake. To jump to a chapter, tap one of the small diamonds on the left edge.",
    notice: `This site tells the story of public data. It is not a monitoring service and makes no forecasts: the official information comes from the <a href="https://www.ov.ingv.it/">Osservatorio Vesuviano</a> and the <a href="https://rischi.protezionecivile.gov.it/en/volcanic/volcanoes-italy/phlegraean-fields/">Civil Protection Department</a>.`,
    s_intro: `<p>This is Pozzuoli. Each dot is one earthquake recorded from January 2022 to March 2025: <b data-fill="nAll"></b> in all, nearly 9 in 10 below magnitude 1, too weak to be felt.</p>
      <p>The diamonds are the quakes of magnitude 3 or more. For these the record runs to December 2026.</p>`,
    s_ring: `<p>The quakes do not follow the shore of the bay. They form a ring about <b data-fill="ringD"></b> across, around Pozzuoli harbour, where the ground has risen most. To the south it runs under the bay, to the north under the town.</p>
      <p>Towards Monte Nuovo the ring has a gap (yellow circle): only <b data-fill="gapN"></b> of the <b data-fill="ringN"></b> quakes along the ring fall there. Why there are so few is not yet clear.</p>`,
    s_caldera: `<p>Two much larger rings surround it. They are the rims of the caldera: the edges of the ground that sank after two very large eruptions, 39,000 and 15,000 years ago. The bay of Pozzuoli lies inside the younger rim, which is about <b data-fill="youngW"></b> across on land.</p>
      <p>Under the sea their course is uncertain, so the map shows only the parts on land. The ring of quakes lies near the middle of the younger rim.</p>`,
    s_ne: `<p>Along the ring, the quakes gather roughly in three places. Almost two in three, <b data-fill="n_ne"></b>, are to the north-east, under Solfatara and Pisciarelli, where steam comes out of the ground.</p>
      <p>The shallowest quakes are here too: <b data-fill="shallowNE"></b> of those shallower than 1.5 km.</p>`,
    s_east: `<p>The second group runs along the coast towards Bagnoli: <b data-fill="n_e"></b> quakes. They start deeper than those under Solfatara: half of them below <b data-fill="d_e"></b>, against <b data-fill="d_ne"></b> there.</p>`,
    s_west: `<p>The third lies under the bay and Monte Nuovo: <b data-fill="n_w"></b> quakes. In proportion it grew the most, from <b data-fill="w22"></b> quakes in 2022 to <b data-fill="w24"></b> in 2024.</p>`,
    s_under: `<p>Now each quake is drawn at the depth where it started. Two dots that look close together on the map can be kilometres apart in depth.</p>
      <p>A kilometre down is drawn the same length as a kilometre across.</p>
      <p>Drag the picture to turn it and see the quakes from another side.</p>`,
    s_slice: `<p>Here we cut the depth into layers 500 metres thick, and the quakes appear one layer at a time. Scroll to go down one layer. The last layer stops at 4 km; below it there are only <b data-fill="below4"></b> quakes.</p>
      <p class="readout" data-fill="slab"></p>
      <p>Near the surface they gather under Solfatara. Further down, the part of the ring under the bay appears too.</p>`,
    s_shape: `<p>Put together, the quakes outline a ring tilted towards the sea. On the north side they gather about <b data-fill="ringTop"></b> down; on the south side, under the bay, about <b data-fill="ringBot"></b> down.</p>
      <p>Quakes under the sea are located less precisely, so the deep southern side is the least certain part.</p>`,
    s_column: `<p>On the north-east side, under Solfatara and Pisciarelli, where hot gas comes out of the ground, the quakes leave the ring and rise in a column to about <b data-fill="colTop"></b> below the surface.</p>
      <p>At its foot, about 2.6 km down and below nearly all the small quakes in that spot, is the quake of 31 July 2026. At magnitude 4.7 it is the largest in the record so far.</p>`,
    s_core: `<p>The harbour is at the centre of the ring. Of the <b data-fill="dN2"></b> quakes deeper than 2 km, only <b data-fill="cN"></b> started within a kilometre of it, inside the dashed cylinder.</p>
      <p>Yet this is where the ground has risen most.</p>`,
    s_side: `<p>From the south, the quakes form a thin layer, and below it they thin out. Only <b data-fill="deep"></b> of the <span data-fill="nAll"></span> started 3.7 km down or deeper.</p>`,
    s_size: `<p>Now the same dots by magnitude. Of the <b data-fill="sN"></b> quakes that started shallower than 1.5 km, <b data-fill="sK"></b> reached magnitude 3 or more. Of the <b data-fill="dN"></b> that started 1.5 km down or deeper, <b data-fill="dK"></b> did: in proportion, about <b data-fill="ratio"></b> times as often.</p>
      <p class="small">These magnitudes come from the detailed catalogue of Tan and colleagues, which ends on 20 March 2025. The hollow diamonds are the stronger quakes since then, with the Osservatorio Vesuviano's magnitudes and less precise depths. The two scales can give different values for the same quake.</p>`,
    s_time: `<p>Over time the quakes started deeper. In the first half of 2022, half of them started shallower than <b data-fill="dep22"></b>; in the second half of 2024, shallower than <b data-fill="dep24"></b>. Most quakes stayed as small as before, but the strongest grew: the first quakes of magnitude 4 came in autumn 2023.</p>
      <p>The dots stop in March 2025, when the detailed catalogue ends. After that the chart shows only the quakes of magnitude 3 or more, from the Osservatorio Vesuviano.</p>`,
    s_calendar: `<p>Here are the stronger quakes year by year, with the rain of each week. <b data-fill="n4s"></b> of the <b data-fill="n4"></b> quakes of magnitude 4 or more came between May and July.</p>
      <p>The first of them came in September 2023, so there are only three summers to compare, and we picked out those months after looking at the data. It is too early to tell whether the pattern holds.</p>`,
    s_square: `<p>Two quakes in 2025 both measured 4.6. In the 30 days before the one of 13 March, <b data-fill="rainMar"></b> of rain fell; before the one of 30 June, <b data-fill="rainJun"></b>.</p>
      <p>Each diamond is a day with a quake of magnitude 3 or more, <b data-fill="sqN"></b> days in all. The further right, the more rain fell in the 30 days before, compared with the same totals for the days around it; the higher, the warmer those days were. If rain or heat set quakes off, the diamonds would lean towards the wetter or the warmer side. <b data-fill="sqR"></b> are in the wetter half and <b data-fill="sqL"></b> in the drier half<span data-fill="sqM"></span>.</p>`,
    s_annual: `<p>Over decades, the quakes have come in the periods when the ground rises. Since 1940 there have been four (pink bands). The bars at the bottom count the quakes of magnitude 3 or more since the catalogue begins, in 1983: <b data-fill="q8384"></b> in 1983 and 1984, none from 1985 to 2018, <b data-fill="q25"></b> in 2025 alone. If rain set the quakes off, these periods would begin in wet years.</p>
      <p>The 1969 to 1972 crisis came in the wettest four years in a row on record, the 1982 to 1984 crisis in ordinary years, and since 2005 the rain has been close to average. Rain does not explain when the quakes come.</p>`,
    s_days: `<p>A closer look at the days before each of the <b data-fill="d4N"></b> quakes of magnitude 4 or more. On the left, the rain of each of the 14 days before; on the right, how much warmer or cooler than normal for its date each day was.</p>
      <p>At least 1 mm of rain fell on the second, third or fourth day before (the outlined columns) <b data-fill="dWet"></b> of them. On ordinary days of these years that happens <span data-fill="dBase"></span> of the time, so about <span data-fill="dExp"></span> would be expected. With so few quakes the difference could be chance, and we noticed it only after looking.</p>
      <p>Almost every day was warmer than normal, and so were most days since 2023, so the warmth says nothing about the quakes.</p>`,
    s_tannual: `<p>The same years by temperature. The yearly average rose from <b data-fill="t70"></b> in the 1970s to <b data-fill="t20"></b> in 2020 to 2025.</p>
      <p>The crises of 1969 to 1972 and 1982 to 1984 came in years cooler than average, the current one in the warmest years of the record. The quakes came in cool years and in warm ones, so temperature does not explain them either.</p>`,
    s_end: `<p>Back to the map. In the explorer you can follow the quakes year by year, pick out one area of the map, and filter them by magnitude and depth. To compare the two quakes of magnitude 4.6 in 2025, look for 13 March and 30 June in its calendar.</p>
      <p><a class="cta" href="explore.html">Explore the data</a></p>`,
    toc: "Contents",
    t_intro: "Pozzuoli and its quakes", t_ring: "The ring of quakes", t_caldera: "The caldera rims", t_ne: "The north-east group", t_east: "The east group", t_west: "The west group",
    t_under: "Underground, to scale: drag to turn it", t_slice: "Layer by layer", t_shape: "The tilted ring", t_column: "The column under Solfatara", t_core: "The middle of the ring", t_side: "Seen from the side",
    t_size: "Depth and magnitude", t_time: "Over time", t_calendar: "Year by year, with the rain", t_square: "The weather before the strong quakes", t_annual: "Rain since 1940", t_days: "The days before", t_tannual: "Temperature since 1940",
    nav_story: "The story", nav_explore: "Explore the data", nav_research: "Active research", ch_map: "The map", ch_under: "Underground", ch_time: "Magnitude and time", ch_weather: "Weather",
    dataH: "Data",
    dataList: `<li>Dots: the detailed catalogue of Tan, Tramelli, Gammaldi, Beroza, Ellsworth and Marzocchi (2025), <a href="https://doi.org/10.1126/science.adw9038">Science</a>, data on <a href="https://doi.org/10.5281/zenodo.16562216">Zenodo</a> under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. It lists 54,319 quakes from January 2022 to 20 March 2025, and 43,087 of them have a magnitude. The story leaves out the <span data-fill="nNeg"></span> weakest, with magnitudes below zero, and shows the other <span data-fill="nAll"></span>.</li>
      <li>Diamonds: the Osservatorio Vesuviano's magnitudes, from its own catalogue for 2022 and 2023 (GOSSIP: Ricciolino, Lo Bascio and Esposito 2024, <a href="https://doi.org/10.13127/gossip">INGV</a>) and from the INGV event service from 2024 (<a href="https://doi.org/10.13127/ISIDE">ISIDe</a>), placed where the detailed catalogue located them while it runs. INGV shares both under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</li>
      <li>Caldera rims: the boundaries of Vitale and Isaia (2014), traced from figure 1 of Sparice and others (2024), <a href="https://doi.org/10.1016/j.jvolgeores.2024.108209">Journal of Volcanology and Geothermal Research</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Only the parts on land are drawn.</li>
      <li>Uplift: the periods and their size from Petrosino and others (2021) and Vanorio and others (2025); since 2005, the RITE GPS station at Pozzuoli harbour (De Martino and others 2025, <a href="https://doi.org/10.5281/zenodo.17132077">Zenodo</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), whose series runs to the end of 2024.</li>
      <li>Quakes per year under the weather charts: magnitude 3 or more, from the Osservatorio Vesuviano's <a href="https://terremoti.ov.ingv.it/gossip/flegrei/">catalogue</a> from May 1983 and the <a href="https://webservices.ingv.it/">INGV event service</a> from 2024. The Observatory's catalogue has no entries from 1985 to 2004, and the INGV catalogue lists no quake of magnitude 3 or more near Pozzuoli in those years.</li>
      <li>Weather: <a href="https://open-meteo.com/">weather data by Open-Meteo.com</a> (Zippenfenig 2023, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), from the ERA5 reanalysis (Hersbach and others 2020). The yearly rain and temperature since 1940 use ERA5 alone. The single days since 2022 use Open-Meteo's default mix, which adds the ECMWF IFS model from 2017. Contains modified Copernicus Climate Change Service information, 2026.</li>
      <li>Coastline: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, ODbL. Map: <a href="https://openfreemap.org/">OpenFreeMap</a>, © OpenMapTiles, data from OpenStreetMap. Code: D3 (<a href="vendor/LICENSE-d3.txt">ISC licence</a>) and MapLibre GL JS (<a href="vendor/LICENSE-maplibre.txt">BSD licence</a>).</li>
      <li>We filtered and converted these data to draw the pictures. Any errors in that work are ours.</li>
      <li>The groups, the weather tests and every result are in the <a href="explore.html">explorer</a>, under Method and sources.</li>`,
    // labels in the pictures
    keyIntro: "Dots: one quake each, January 2022 to March 2025. Diamonds: magnitude 3 or more, to December 2026.",
    ringLabel: "the ring of quakes, about {d} across",
    gapLabel: "almost no quakes here",
    risenMost: "largest uplift: about 1.4 m from 2005 to 2024",
    harbour: "Pozzuoli harbour",
    largest: "{m} on {date}",
    drag: "Drag to turn it",
    dragTouch: "Drag sideways to turn it",
    rimYoung: "caldera rim, 15,000 years ago", rimOld: "caldera rim, 39,000 years ago", bay: "Bay of Pozzuoli", naples: "Naples",
    surface: "surface", kmDeep: "{d} km deep", km: "{d} km",
    slab: "<b>{a} to {b} km deep</b>: {n} quakes",
    slabShort: "{a} to {b} km",
    ringTopLab: "north side: about {d} deep", ringBotLab: "south side: about {d} deep", underHarbour: "under the harbour", columnLab: "column under Solfatara", coreLab: "within 1 km of the harbour, below 2 km: {n} quakes",
    noQuakes: "below about 3.7 km: almost no quakes", west: "west", east: "east",
    depthLabel: "Depth (km)", magLabel: "Magnitude: detailed catalogue; hollow diamonds, Osservatorio Vesuviano", mag3: "magnitude 3",
    shallower: "shallower than 1.5 km", deeper: "1.5 km or deeper", tanEnds: "the detailed catalogue ends here", monthInitials: "JFMAMJJASOND", magLabelShort: "Magnitude",
    keyCal: "Blue bars: rain each week. Shading: May to July. Diamonds: quakes of magnitude 3 or more, lighter below 4.",
    dw: "drier and warmer", ww: "wetter and warmer", dc: "drier and cooler", wc: "wetter and cooler",
    drier: "drier", wetter: "wetter", cooler: "cooler", warmer: "warmer",
    sqX: "Rain in the 30 days before, against the days around it", sqY: "Temperature, same days",
    ep1: ["1950 to 52", "rose 0.5 to 0.75 m"], ep2: ["1969 to 72", "rose 1.7 m"], ep3: ["1982 to 84", "rose 1.8 m"], ep4: ["2005 to now", "rose 1.4 m by end of 2024"],
    rainYear: "Rain per year, mm", tempYear: "Average temperature per year, °C", avg10: "10-year average",
    tipMag: "Magnitude {m}, {d} km deep", srcTan: "detailed catalogue", srcOV: "Osservatorio Vesuviano magnitude",
    tipRain: "Rain in the 30 days before: {mm} mm, more than {k} of the {n} days around it",
    tipTemp: "Temperature against normal: {t} °C, warmer than {k} of {n}",
    daysRain: "Rain, mm per day", daysTemp: "Temperature, compared with normal", daysAxis: "days before the quake", daysDry: "under 1 mm", sqMid: ", and {n} exactly on the dividing line", daysBefore: "{n} days before the quake", dayBefore1: "the day before the quake", tipDayRain: "{mm} mm of rain", tipDayTemp: "{t} °C from normal",
    tipYearRain: "{mm} mm of rain", tipYearTemp: "{t} °C on average",
    q3Title: "Quakes of magnitude 3 or more per year", noCat: ["no catalogue", "before 1983"], tipQ3: "{n} quakes of magnitude 3 or more", tipQ3none: "no quakes of magnitude 3 or more", q3From: "the catalogue starts in May", q3To: "to {d}",
  },
  it: {
    title: "Falanghina · Dove avvengono i terremoti nei Campi Flegrei?",
    h1: "Dove avvengono i terremoti nei Campi Flegrei?",
    lede: "Dal 2005 alla fine del 2024 il suolo al porto di Pozzuoli, poco a ovest di Napoli, si è alzato di circa 1,4 metri, e continua a salire. Sulla mappa migliaia di scosse disegnano un anello attorno al porto, e al centro si vedono pochi punti. Scorri per andare avanti, e passa il cursore su un punto o un rombo per vedere i dettagli della scossa.",
    ledeTouch: "Dal 2005 alla fine del 2024 il suolo al porto di Pozzuoli, poco a ovest di Napoli, si è alzato di circa 1,4 metri, e continua a salire. Sulla mappa migliaia di scosse disegnano un anello attorno al porto, e al centro si vedono pochi punti. Scorri per andare avanti, e tocca un punto o un rombo per vedere i dettagli della scossa. Per saltare a un capitolo, tocca Indice in alto.",
    ledeTouchWide: "Dal 2005 alla fine del 2024 il suolo al porto di Pozzuoli, poco a ovest di Napoli, si è alzato di circa 1,4 metri, e continua a salire. Sulla mappa migliaia di scosse disegnano un anello attorno al porto, e al centro si vedono pochi punti. Scorri per andare avanti, e tocca un punto o un rombo per vedere i dettagli della scossa. Per saltare a un capitolo, tocca uno dei piccoli rombi sul bordo sinistro.",
    notice: `Questo sito racconta dati pubblici. Non è un servizio di monitoraggio e non fa previsioni: le informazioni ufficiali sono quelle dell'<a href="https://www.ov.ingv.it/">Osservatorio Vesuviano</a> e della <a href="https://rischi.protezionecivile.gov.it/it/vulcanico/vulcani-italia/campi-flegrei/">Protezione Civile</a>.`,
    s_intro: `<p>Questa è Pozzuoli. Ogni punto è una scossa registrata tra gennaio 2022 e marzo 2025: <b data-fill="nAll"></b> in tutto, quasi 9 su 10 sotto magnitudo 1, troppo deboli per essere sentite.</p>
      <p>I rombi sono le scosse di magnitudo 3 o più. Per queste la serie arriva a dicembre 2026.</p>`,
    s_ring: `<p>I terremoti non seguono la costa del golfo. Formano un anello largo circa <b data-fill="ringD"></b> attorno al porto di Pozzuoli, dove il suolo si è sollevato di più. A sud passa sotto il golfo, a nord sotto la città.</p>
      <p>Verso Monte Nuovo l'anello ha un vuoto (cerchio giallo): lì cadono solo <b data-fill="gapN"></b> delle <b data-fill="ringN"></b> scosse dell'anello. Il motivo non è ancora chiaro.</p>`,
    s_caldera: `<p>Attorno ci sono due anelli molto più grandi. Sono i bordi della caldera, cioè del terreno sprofondato dopo due grandi eruzioni, 39.000 e 15.000 anni fa. Il golfo di Pozzuoli sta dentro il bordo più recente, largo circa <b data-fill="youngW"></b> sulla terraferma.</p>
      <p>Sotto il mare il loro percorso è incerto, quindi la mappa mostra solo i tratti sulla terraferma. L'anello dei terremoti sta vicino al centro del bordo più recente.</p>`,
    s_ne: `<p>Lungo l'anello, i terremoti si raccolgono a grandi linee in tre zone. Quasi due su tre, <b data-fill="n_ne"></b>, sono a nord-est, sotto la Solfatara e Pisciarelli, dove dal suolo esce vapore.</p>
      <p>Qui ci sono anche le scosse più superficiali: il <b data-fill="shallowNE"></b> di quelle a meno di 1,5 km di profondità.</p>`,
    s_east: `<p>Il secondo gruppo segue la costa verso Bagnoli: <b data-fill="n_e"></b> terremoti. Partono più in profondità che sotto la Solfatara: la metà sotto i <b data-fill="d_e"></b>, contro <b data-fill="d_ne"></b>.</p>`,
    s_west: `<p>Il terzo sta sotto il golfo e il Monte Nuovo: <b data-fill="n_w"></b> terremoti. In proporzione è cresciuto più degli altri, da <b data-fill="w22"></b> scosse nel 2022 a <b data-fill="w24"></b> nel 2024.</p>`,
    s_under: `<p>Ora ogni scossa è disegnata alla profondità in cui è partita. Due punti vicini sulla mappa possono trovarsi a chilometri di distanza in profondità.</p>
      <p>Un chilometro in verticale è lungo quanto un chilometro in orizzontale.</p>
      <p>Trascina la figura per ruotarla e guardare le scosse da un altro lato.</p>`,
    s_slice: `<p>Qui abbiamo diviso la profondità in strati di 500 metri, e le scosse compaiono uno strato alla volta. Scorri per scendere di uno strato. L'ultimo strato si ferma a 4 km; più sotto ci sono solo <b data-fill="below4"></b> scosse.</p>
      <p class="readout" data-fill="slab"></p>
      <p>Vicino alla superficie si concentrano sotto la Solfatara. Più in profondità compare anche il tratto dell'anello sotto il golfo.</p>`,
    s_shape: `<p>Nel complesso, le scosse disegnano un anello inclinato verso il mare. Sul lato nord si concentrano a circa <b data-fill="ringTop"></b> di profondità; sul lato sud, sotto il golfo, a circa <b data-fill="ringBot"></b>.</p>
      <p>Le scosse sotto il mare sono localizzate con meno precisione, quindi il lato sud, il più profondo, è la parte meno certa.</p>`,
    s_column: `<p>Sul lato nord-est, sotto la Solfatara e Pisciarelli, dove dal suolo escono gas caldi, le scosse lasciano l'anello e salgono in una colonna fino a circa <b data-fill="colTop"></b> dalla superficie.</p>
      <p>Alla base, a circa 2,6 km di profondità e sotto quasi tutti i piccoli terremoti di quel punto, c'è la scossa del 31 luglio 2026. Con magnitudo 4,7 è la più forte della serie finora.</p>`,
    s_core: `<p>Il porto è al centro dell'anello. Delle <b data-fill="dN2"></b> scosse a più di 2 km di profondità, solo <b data-fill="cN"></b> sono partite entro un chilometro dal porto, dentro il cilindro tratteggiato.</p>
      <p>Eppure è proprio qui che il suolo si è sollevato di più.</p>`,
    s_side: `<p>Viste da sud, le scosse formano uno strato sottile, e più in basso si diradano. Solo <b data-fill="deep"></b> delle <span data-fill="nAll"></span> sono partite a 3,7 km di profondità o più.</p>`,
    s_size: `<p>Ora gli stessi punti per magnitudo. Delle <b data-fill="sN"></b> scosse partite a meno di 1,5 km, <b data-fill="sK"></b> hanno raggiunto magnitudo 3 o più. Delle <b data-fill="dN"></b> partite a 1,5 km o più, <b data-fill="dK"></b>: in proporzione, circa <b data-fill="ratio"></b> volte più spesso.</p>
      <p class="small">Queste magnitudo vengono dal catalogo dettagliato di Tan e colleghi, che finisce il 20 marzo 2025. I rombi vuoti sono le scosse più forti da allora, con le magnitudo dell'Osservatorio Vesuviano e profondità meno precise. Le due scale possono dare valori diversi per la stessa scossa.</p>`,
    s_time: `<p>Col tempo le scosse sono partite più in profondità. Nella prima metà del 2022 la metà partiva a meno di <b data-fill="dep22"></b>; nella seconda metà del 2024, a meno di <b data-fill="dep24"></b>. La maggior parte è rimasta piccola come prima, ma le più forti sono cresciute: le prime scosse di magnitudo 4 sono arrivate nell'autunno 2023.</p>
      <p>I punti si fermano a marzo 2025, quando finisce il catalogo dettagliato. Da lì il grafico mostra solo le scosse di magnitudo 3 o più dell'Osservatorio Vesuviano.</p>`,
    s_calendar: `<p>Ecco le scosse più forti anno per anno, con la pioggia di ogni settimana. <b data-fill="n4s"></b> delle <b data-fill="n4"></b> scosse di magnitudo 4 o più sono arrivate tra maggio e luglio.</p>
      <p>La prima è di settembre 2023: ci sono solo tre estati da confrontare, e abbiamo scelto quei mesi dopo aver visto i dati. È presto per dire se lo schema si ripete.</p>`,
    s_square: `<p>Due scosse del 2025 hanno avuto la stessa magnitudo, 4,6. Nei 30 giorni prima di quella del 13 marzo sono caduti <b data-fill="rainMar"></b> di pioggia; prima di quella del 30 giugno, <b data-fill="rainJun"></b>.</p>
      <p>Ogni rombo è un giorno con una scossa di magnitudo 3 o più: <b data-fill="sqN"></b> giorni in tutto. Più è a destra, più pioggia è caduta nei 30 giorni prima, rispetto agli stessi totali dei giorni vicini; più è in alto, più quei giorni sono stati caldi. Se pioggia o caldo facessero scattare le scosse, i rombi tenderebbero verso il lato più piovoso o più caldo. <b data-fill="sqR"></b> stanno nella metà più piovosa e <b data-fill="sqL"></b> in quella più secca<span data-fill="sqM"></span>.</p>`,
    s_annual: `<p>Su scala di decenni, i terremoti sono arrivati nei periodi in cui il suolo si solleva. Dal 1940 ce ne sono stati quattro (fasce rosa). Le barre in basso contano le scosse di magnitudo 3 o più da quando comincia il catalogo, nel 1983: <b data-fill="q8384"></b> tra il 1983 e il 1984, nessuna dal 1985 al 2018, <b data-fill="q25"></b> nel solo 2025. Se fosse la pioggia a farle scattare, questi periodi comincerebbero in anni piovosi.</p>
      <p>La crisi del 1969-1972 è arrivata nei quattro anni di fila più piovosi della serie, quella del 1982-1984 in anni normali, e dal 2005 la pioggia è stata vicina alla media. La pioggia non spiega quando arrivano le scosse.</p>`,
    s_days: `<p>Uno sguardo più da vicino ai giorni prima di ciascuna delle <b data-fill="d4N"></b> scosse di magnitudo 4 o più. A sinistra la pioggia di ognuno dei 14 giorni precedenti; a destra quanto ogni giorno è stato più caldo o più fresco della norma per quella data.</p>
      <p>Almeno 1 mm di pioggia è caduto il secondo, il terzo o il quarto giorno prima (le colonne riquadrate) di <b data-fill="dWet"></b> di queste scosse. Nei giorni normali di questi anni succede il <span data-fill="dBase"></span> delle volte, quindi ce ne aspetteremmo circa <span data-fill="dExp"></span>. Con così poche scosse la differenza può essere un caso, e l'abbiamo notata solo dopo aver guardato i dati.</p>
      <p>Quasi tutti i giorni sono stati più caldi della norma, come la maggior parte dei giorni dal 2023, quindi il caldo non dice nulla sulle scosse.</p>`,
    s_tannual: `<p>Gli stessi anni, per temperatura. La media annua è passata da <b data-fill="t70"></b> negli anni Settanta a <b data-fill="t20"></b> tra il 2020 e il 2025.</p>
      <p>Le crisi del 1969-1972 e del 1982-1984 sono arrivate in anni più freschi della media, quella attuale negli anni più caldi della serie. Le scosse sono arrivate in anni freschi e in anni caldi, quindi nemmeno la temperatura le spiega.</p>`,
    s_end: `<p>Di nuovo la mappa. Nell'esploratore puoi seguire le scosse anno per anno, isolare una zona della mappa e filtrarle per magnitudo e profondità. Per confrontare le due scosse di magnitudo 4,6 del 2025, cerca il 13 marzo e il 30 giugno nel calendario.</p>
      <p><a class="cta" href="explore.html">Esplora i dati</a></p>`,
    toc: "Indice",
    t_intro: "Pozzuoli e i suoi terremoti", t_ring: "L'anello dei terremoti", t_caldera: "I bordi della caldera", t_ne: "Il gruppo nord-est", t_east: "Il gruppo est", t_west: "Il gruppo ovest",
    t_under: "Sottoterra, in scala: trascina per ruotare", t_slice: "Strato per strato", t_shape: "L'anello inclinato", t_column: "La colonna sotto la Solfatara", t_core: "Il centro dell'anello", t_side: "Visti di lato",
    t_size: "Profondità e magnitudo", t_time: "Nel tempo", t_calendar: "Anno per anno, con la pioggia", t_square: "Il tempo prima delle scosse forti", t_annual: "La pioggia dal 1940", t_days: "I giorni prima", t_tannual: "La temperatura dal 1940",
    nav_story: "Il racconto", nav_explore: "Esplora i dati", nav_research: "Ricerca in corso", ch_map: "La mappa", ch_under: "Sottoterra", ch_time: "Magnitudo e tempo", ch_weather: "Il meteo",
    dataH: "Dati",
    dataList: `<li>Punti: il catalogo dettagliato di Tan, Tramelli, Gammaldi, Beroza, Ellsworth e Marzocchi (2025), <a href="https://doi.org/10.1126/science.adw9038">Science</a>, dati su <a href="https://doi.org/10.5281/zenodo.16562216">Zenodo</a> con licenza <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Elenca 54.319 terremoti da gennaio 2022 al 20 marzo 2025, e 43.087 hanno una magnitudo. Il racconto lascia fuori le <span data-fill="nNeg"></span> più deboli, con magnitudo sotto zero, e mostra le altre <span data-fill="nAll"></span>.</li>
      <li>Rombi: le magnitudo dell'Osservatorio Vesuviano, dal suo catalogo per il 2022 e il 2023 (GOSSIP: Ricciolino, Lo Bascio ed Esposito 2024, <a href="https://doi.org/10.13127/gossip">INGV</a>) e dal servizio eventi INGV dal 2024 (<a href="https://doi.org/10.13127/ISIDE">ISIDe</a>), collocate dove le localizza il catalogo dettagliato finché copre il periodo. L'INGV li condivide entrambi con licenza <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</li>
      <li>Bordi della caldera: i limiti di Vitale e Isaia (2014), ricalcati dalla figura 1 di Sparice e altri (2024), <a href="https://doi.org/10.1016/j.jvolgeores.2024.108209">Journal of Volcanology and Geothermal Research</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Sono disegnati solo i tratti sulla terraferma.</li>
      <li>Sollevamento: i periodi e la loro entità da Petrosino e altri (2021) e Vanorio e altri (2025); dal 2005, la stazione GPS RITE al porto di Pozzuoli (De Martino e altri 2025, <a href="https://doi.org/10.5281/zenodo.17132077">Zenodo</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), la cui serie arriva alla fine del 2024.</li>
      <li>Scosse per anno sotto i grafici del meteo: magnitudo 3 o più, dal <a href="https://terremoti.ov.ingv.it/gossip/flegrei/">catalogo</a> dell'Osservatorio Vesuviano da maggio 1983 e dal <a href="https://webservices.ingv.it/">servizio eventi INGV</a> dal 2024. Il catalogo dell'Osservatorio non ha voci dal 1985 al 2004, e il catalogo INGV non elenca scosse di magnitudo 3 o più vicino a Pozzuoli in quegli anni.</li>
      <li>Meteo: <a href="https://open-meteo.com/">dati meteo di Open-Meteo.com</a> (Zippenfenig 2023, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), dalla rianalisi ERA5 (Hersbach e altri 2020). La pioggia e la temperatura annue dal 1940 usano solo ERA5. I singoli giorni dal 2022 usano la combinazione predefinita di Open-Meteo, che dal 2017 aggiunge il modello ECMWF IFS. Contiene informazioni modificate del Copernicus Climate Change Service, 2026.</li>
      <li>Costa: © contributori di <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, ODbL. Mappa: <a href="https://openfreemap.org/">OpenFreeMap</a>, © OpenMapTiles, dati da OpenStreetMap. Codice: D3 (<a href="vendor/LICENSE-d3.txt">licenza ISC</a>) e MapLibre GL JS (<a href="vendor/LICENSE-maplibre.txt">licenza BSD</a>).</li>
      <li>Abbiamo filtrato e convertito questi dati per disegnare le figure. Eventuali errori in questo lavoro sono nostri.</li>
      <li>I gruppi, i test sul meteo e tutti i risultati sono nell'<a href="explore.html">esploratore</a>, alla voce Metodo e fonti.</li>`,
    keyIntro: "Punti: un terremoto ciascuno, da gennaio 2022 a marzo 2025. Rombi: magnitudo 3 o più, fino a dicembre 2026.",
    ringLabel: "l'anello dei terremoti, largo circa {d}",
    gapLabel: "qui quasi nessuna scossa",
    risenMost: "massimo sollevamento: circa 1,4 m dal 2005 al 2024",
    harbour: "Porto di Pozzuoli",
    largest: "{m} il {date}",
    drag: "Trascina per ruotare",
    dragTouch: "Trascina di lato per ruotare",
    rimYoung: "bordo della caldera, 15.000 anni fa", rimOld: "bordo della caldera, 39.000 anni fa", bay: "Golfo di Pozzuoli", naples: "Napoli",
    surface: "superficie", kmDeep: "{d} km di profondità", km: "{d} km",
    slab: "<b>Da {a} a {b} km di profondità</b>: {n} terremoti",
    slabShort: "da {a} a {b} km",
    ringTopLab: "lato nord: circa {d}", ringBotLab: "lato sud: circa {d}", underHarbour: "sotto il porto", columnLab: "colonna sotto la Solfatara", coreLab: "entro 1 km dal porto, sotto i 2 km: {n} terremoti",
    noQuakes: "sotto i 3,7 km circa: quasi nessun terremoto", west: "ovest", east: "est",
    depthLabel: "Profondità (km)", magLabel: "Magnitudo: catalogo dettagliato; rombi vuoti, Osservatorio Vesuviano", mag3: "magnitudo 3",
    shallower: "a meno di 1,5 km", deeper: "a 1,5 km o più", tanEnds: "qui finisce il catalogo dettagliato", monthInitials: "GFMAMGLASOND", magLabelShort: "Magnitudo",
    keyCal: "Barre blu: pioggia di ogni settimana. Fascia: da maggio a luglio. Rombi: scosse di magnitudo 3 o più, più chiari sotto 4.",
    dw: "più secco e più caldo", ww: "più piovoso e più caldo", dc: "più secco e più fresco", wc: "più piovoso e più fresco",
    drier: "più secco", wetter: "più piovoso", cooler: "più fresco", warmer: "più caldo",
    sqX: "Pioggia nei 30 giorni prima, rispetto ai giorni vicini", sqY: "Temperatura, stessi giorni",
    ep1: ["1950-52", "+0,5-0,75 m"], ep2: ["1969-72", "+1,7 m"], ep3: ["1982-84", "+1,8 m"], ep4: ["dal 2005", "+1,4 m a fine 2024"],
    rainYear: "Pioggia annua, mm", tempYear: "Temperatura media annua, °C", avg10: "media su 10 anni",
    tipMag: "Magnitudo {m}, profondità {d} km", srcTan: "catalogo dettagliato", srcOV: "magnitudo dell'Osservatorio Vesuviano",
    tipRain: "Pioggia nei 30 giorni prima: {mm} mm, più di {k} dei {n} giorni vicini",
    tipTemp: "Temperatura rispetto alla norma: {t} °C, più caldo di {k} su {n}",
    daysRain: "Pioggia, mm al giorno", daysTemp: "Temperatura, rispetto alla norma", daysAxis: "giorni prima della scossa", daysDry: "sotto 1 mm", sqMid: ", e {n} esattamente sulla linea di mezzo", daysBefore: "{n} giorni prima della scossa", dayBefore1: "il giorno prima della scossa", tipDayRain: "{mm} mm di pioggia", tipDayTemp: "{t} °C rispetto alla norma",
    tipYearRain: "{mm} mm di pioggia", tipYearTemp: "{t} °C di media",
    q3Title: "Scosse di magnitudo 3 o più per anno", noCat: ["nessun catalogo", "prima del 1983"], tipQ3: "{n} scosse di magnitudo 3 o più", tipQ3none: "nessuna scossa di magnitudo 3 o più", q3From: "il catalogo comincia a maggio", q3To: "al {d}",
  },
};
