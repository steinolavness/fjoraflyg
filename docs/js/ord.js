// Fjøraflyg v2 – replikkar (rein data). id = "kategori:nr"; rekkjefølgja skal ikkje endrast.
// kjelde: 'uttrykk' (§6.3-lista), 'trekk' (dokumenterte dialekttrekk) eller 'forslag'. stad når kjelda ikkje er Sogndal.

// Dokumenterte uttrykk (sjå ORDLISTE.md for kjelder). Neste-bygd-uttrykk (17–21) har stad.
export const UTTRYKK = [
  { nr: 1, tekst: 'Stao no pao', tyding: 'slagordet til Sogndal Fotball', stad: 'Sogndal', kjelde: 'Sogndal Fotball', re: 'stao no pao' },
  { nr: 2, tekst: 'kest', tyding: 'kva', stad: 'Sogndal', kjelde: 'NRK Vestland, «Sognedialekta forsvinn» (2008)', re: '\\bkest\\b' },
  { nr: 3, tekst: 'kelais', tyding: 'korleis (yngre)', stad: 'Sogndal', kjelde: 'NRK Vestland 2008', re: '\\bkelais\\b' },
  { nr: 4, tekst: 'koffør', tyding: 'kvifor (yngre)', stad: 'Sogndal', kjelde: 'NRK Vestland 2008', re: '\\bkoffør\\b' },
  { nr: 5, tekst: 'kefo', tyding: 'spørjeord (yngre), tyding ikkje stadfesta', stad: 'Sogndal', kjelde: 'NRK Vestland 2008', re: '\\bkefo\\b' },
  { nr: 6, tekst: 'baot', tyding: 'båt', stad: 'Sogn', kjelde: 'Wikipedia «Sognemål»; Dialektbasen for Sogndal (UiB)', re: '\\bbaot' },
  { nr: 7, tekst: 'pao', tyding: 'på', stad: 'Sogn', kjelde: 'Wikipedia «Sognemål»; Dialektbasen for Sogndal (UiB)', re: '\\bpao\\b' },
  { nr: 8, tekst: 'jentao', tyding: 'jenta (tradisjonelt)', stad: 'Sogndal', kjelde: 'NRK Vestland 2008', re: '\\bjentao\\b' },
  { nr: 9, tekst: 'soli', tyding: 'sola (tradisjonelt)', stad: 'Sogndal', kjelde: 'NRK Vestland 2008', re: '\\bsoli\\b' },
  { nr: 10, tekst: 'bygdi / husi', tyding: 'bygda / husa', stad: 'Sogndal', kjelde: 'Dialektbasen for Sogndal (UiB)', re: '\\b(bygdi|husi)\\b' },
  { nr: 11, tekst: 'stoladn / bøkedn', tyding: 'stolane / bøkene', stad: 'Sogndal', kjelde: 'Dialektbasen for Sogndal (UiB)', re: '\\b(stoladn|bøkedn)\\b' },
  { nr: 12, tekst: 'kadla', tyding: 'kalla', stad: 'Sogndal', kjelde: 'Dialektbasen for Sogndal (UiB)', re: '\\bkadla' },
  { nr: 13, tekst: 'gjedne', tyding: 'gjerne', stad: 'Sogndal', kjelde: 'Dialektbasen for Sogndal (UiB)', re: '\\bgjedne\\b' },
  { nr: 14, tekst: 'finna / fara', tyding: 'finne / fare (a-infinitiv)', stad: 'Indre Sogn', kjelde: 'Store norske leksikon, «dialekter i Sogn og Fjordane»', re: '\\b(finna|fara)\\b' },
  { nr: 15, tekst: 'maonaskinstur', tyding: 'skitur i måneskin', stad: 'Sogndal', kjelde: 'Sogndal Skisenter Hodlekve, side om fjellski', re: 'maonaskin' },
  { nr: 16, tekst: '«E6»', tyding: 'kallenamn på turløypa til Høgehaug', stad: 'Sogndal', kjelde: 'Sogndal Skisenter Hodlekve, side om fjellski', re: '\\bE6\\b' },
  { nr: 17, tekst: 'tjo-hei, hælane i taket og tennene i veggen', tyding: 'full fest', stad: 'Hafslo, Luster', kjelde: 'NRK Vestland, «Klarar du gjette kva han seier?» (2013)', re: 'tjo-hei' },
  { nr: 18, tekst: 'De tinga og me bringa', tyding: 'de bestiller, vi kjem med det', stad: 'Hafslo, Luster', kjelde: 'NRK Vestland 2013', re: 'tinga og me bringa' },
  { nr: 19, tekst: 'hi sio', tyding: 'den andre sida (av vatnet)', stad: 'Hafslo, Luster', kjelde: 'NRK Vestland 2013', re: '\\bhi sio\\b' },
  { nr: 20, tekst: 'bjaongsa', tyding: 'gå skeivt og tungt', stad: 'Vik', kjelde: 'Vikjavev, ordsamling for vikjamål', re: 'bjaongsa' },
  { nr: 21, tekst: 'spraong', tyding: 'sprang', stad: 'Vik', kjelde: 'Vikjavev, ordsamling for vikjamål', re: '\\bspraong\\b' },
];
const UT_RE = UTTRYKK.map((u) => [new RegExp(u.re, 'i'), u]);
// Dialektmerke frå §6.1 (same liste blir brukt i testane)
export const MERKE = [/ao/i, /\b(kest|kelais|koffør|kefo)\b/i, /\b\w+(adn|edn)\b/i,
  /\b(bygdi|husi|soli|lufti|greini|bygdi|jentao|gjedne|kadla\w*|fadla|bjødn)\b/i,
  /\b(vera|fara|finna|kasta|flyga|plukka|ropa|kjøpa|treffa|venta|koma|stiga|taka|gjera|halda|sjaa)\b/i];
const USIKKER = /\b(kefo|flyga|fadla|bjødn|barnaol)\b|\b(?!stoladn\b|bøkedn\b)\w+(adn|edn)\b/i;

function R(kat, liste) {
  return liste.map((tekst, i) => {
    let kjelde = 'forslag', stad;
    // Nabobygd-uttrykka (17–21) vinn, slik at stad blir sett
    const treff = UT_RE.filter(([re]) => re.test(tekst)).map(([, u]) => u).sort((a, b) => b.nr - a.nr)[0];
    if (treff) { kjelde = 'uttrykk'; if (treff.stad !== 'Sogndal') stad = treff.stad; }
    else if (MERKE.some((re) => re.test(tekst))) kjelde = 'trekk';
    const r = { id: `${kat}:${i + 1}`, tekst, sikker: !USIKKER.test(tekst), kjelde };
    if (stad) r.stad = stad;
    return r;
  });
}

export const ORD = {
  start: R('start', ['Stao no pao! Fjøra ventar.', 'Kest ventar du pao? Opp i lufti!', 'Ut av sofaen og opp i lufti.',
    'Fjorden ligg blank, og soli skin.', 'Hald fast i sekken og fly pao.', 'Over Fjøra. Kelais skal dette enda?',
    'Klar, ferdig, fara!', 'No må du fara, det er kamp i dag.']),
  samle: R('samle', ['Eple pao greini! Sogn leverer.', 'Eit eple om dagen held måsadn unna.', 'Frukt pao farten, det likar me.',
    'Raudt og godt, rett frå bygdi.', 'Den hekk laust pao greini.', 'Nok eit i sekken, berre finna fleire.',
    'Fruktbygdi leverer, som vanleg.', 'Det er berre å finna fleire.']),
  lag_blir_med: R('lag_blir_med', ['Nok ein som vil vera med pao laget.', 'Ein til pao laget! Skjerfet pao.',
    'Laget veks. Gutadn kjem flygande.', 'Han kom frå kiosken og vart med pao.', 'Supporteradn flyg no òg, ja.',
    'Meir folk i lufti enn pao benken.', 'Jentao hang seg pao. Sjølvsagt.']),
  lag_fell_ut: R('lag_fell_ut', ['Han gjekk heim til mor. Kest no?', 'Ein av gutadn tok baoten heim.', 'Ein mindre pao laget. Uff.',
    'Jentao fekk nok for i dag.', 'Han tok baoten heim i staden.', 'Laget krympar. Hald kursen pao.',
    'Ein supporter i fjorden. Han symjer.']),
  nesten_treff: R('nesten_treff', ['Huff, det var nære! Pust pao.', 'Den var tett. Pust no.', 'Ein centimeter frå tap. Kest no?',
    'Søren, det suste i skjerfet.', 'Flaks er gjedne ein ferdigheit.', 'Kest var det? Det var nære!',
    'Mor ville ikkje ha sett pao det.']),
  saft: R('saft', ['Saft i tanken! Full fres.', 'Raud saft, dobbel lukke pao.', 'No gjeng det pao saft og mot.',
    'Saftturbo! Hald deg fast pao.', 'Heimelaga drivstoff frå bygdi.', 'Det smakar sommar og fart.',
    'Dobbelt opp! Berre plukka i veg.']),
  meter: R('meter', ['Lang tur, og ikkje sliten pao langt nær.', 'Meter for meter. Kelais gjeng det?', 'Dette er lenger enn til kiosken.',
    'Fjøra er lang, sjølv i lufti.', 'Forbi baotadn i full fart.', 'Hald fram, det gjeng fint pao.',
    'Meir luft under sekken! Fara!']),
  publikum: R('publikum', ['Tribuna fyller seg pao.', 'Folk strøymer til Fosshaugane.', 'Høyr kelais dei syng!',
    'Det er kø ved inngangen. Koma inn!', 'Stao no pao, seier heile tribuna.', 'Stoladn pao tribuna er fulle.',
    'Publikum står pao beina.']),
  rekord: R('rekord', ['Ny rekord! Stao no pao!', 'Rekord! Dette vert det snakka om.', 'Ny rekord. Ingen måse stoppa deg.',
    'Rekord, og soli står framleis høgt.', 'Gamle rekorden gjekk heim til mor.', 'Rekorden er din. Fara ein runde til?',
    'Ny bestenotering over Fjøra – gjedne!']),
  go_maase: R('go_maase', ['Måsen tok den. Som vanleg.', 'Måsen vann. Igjen. Koffør?', 'Det var måsen sitt luftrom.',
    'Måsadn har ikkje sertifikat heller.', 'Slegen ut av ein fugl. Klassikar.', 'Måsen skrik siger over bygdi.',
    'Fjøra 1, du 0. Helsing måsadn.']),
  go_kran: R('go_kran', ['Krana stod der før deg.', 'Byggjeplassen vann den duellen.', 'Det var ikkje kranføraren sin feil.',
    'Kran mot flygar. Krana vann pao poeng.', 'Hjelm hadde vore lurt. Gjedne neste gong.', 'Sogndal byggjer husi, du krasjar.',
    'Kest gjorde du no? Rett i krana.']),
  go_mast: R('go_mast', ['Lysmasta lyste, men du flaug pao.', 'Masta stod stille. Du gjorde ikkje.', 'Koffør flaug du rett i masta?',
    'Rett i masta. Koffør der?', 'Lysmasta 1, flygaren 0.', 'Ho står der kvar kamp. Kest trudde du?', 'Ein lysande avslutning.']),
  go_flaggstong: R('go_flaggstong', ['Stonga stod rett. Du gjorde ikkje.', 'Flagget vaiar. Du dett ned pao bakken.', 'Det var ikkje flaggdag for deg.',
    'Rett i stonga. Kelais klarte du det?', 'Flaggstonga vann pao teknikken.', 'Heis flagget pao halv stong.', 'Stonga var der først.']),
  go_hogspent: R('go_hogspent', ['Det sa pang i høgspentlina.', 'Straumen var ikkje pao di side.', 'Høgspent, og du skulle stiga.',
    'Lina heldt. Du gjorde ikkje.', 'Ein sjokkerande slutt.', 'Hald deg unna lina, so gjeng det.', 'Kraftlina vann. Kraftig.']),
  sone_ut: R('sone_ut', []),
  go_skilt: R('go_skilt', ['Skiltet svinga, du svinga ikkje.', 'Les skiltet pao neste tur.', 'Kest stod det pao skiltet? Au.',
    'Skiltet vann pao poeng.', 'Rett i skiltet. Gratis reklame.', 'Pendelen tok deg. Fysikk.', 'Skiltadn i sentrum er harde.']),
  go_fontene: R('go_fontene', ['Fontena spruta deg ned.', 'Fontena tok deg. Kest med ein dusj?', 'Vatn i sekken. Det var det.',
    'Fontena vann. Plask.', 'Du skulle venta til ho slo seg av.', 'Parken er ikkje badeland, koffør bada?', 'Fontena blinka. Du såg det ikkje.']),
  go_flomlys: R('go_flomlys', ['Flomlyset fanga deg.', 'Lyset blinka, du sat pao stolen.', 'Stipla line betyr: flytt deg.',
    'Kampen er ikkje i gang pao lenge!', 'Rett i lyskjeglen. Fint lys.', 'Kest trudde du stipla line var?', 'Lysa pao Fosshaugane vann.']),
  go_fotball: R('go_fotball', ['Ballen sat. Du òg.', 'Heading med heile kroppen. Kest?', 'Rett i ballen. Ikkje mål.',
    'Frispark til Fosshaugane. Venta pao muren.', 'Ballen kom, du stod stille.', 'Koffør heada du ikkje?', 'Stao no pao, men ikkje der.']),
  go_maaseflokk: R('go_maaseflokk', ['Heile flokken tok deg pao ein gong.', 'Måsadn kom i flokk. Typisk.', 'Ein måse er ille, fem er verre.',
    'V-formasjon. Du var midt i.', 'Skrik, så smell.', 'Flokken frå hi sio tok deg.', 'Kelais kunne du ikkje høyra dei?']),
  go_fly: R('go_fly', ['Flyet frå Haukåsen tok deg.', 'Lufthamna vann den.', 'Du er ikkje eit fly, koffør tru det?',
    'Høgt flydd, hardt landa.', 'Flyet hadde forkøyrsrett.', 'Kest gjer du i lufthamna?', 'Ingen boardingkort, ingen tur pao deg.']),
  go_tkrok: R('go_tkrok', ['T-kroken heldt deg fast.', 'Trekket tok deg med opp pao toppen.', 'Ingen heiskort, ingen tur.',
    'Kroken hekta deg. Klassisk.', 'Holentrekket vann.', 'Kest gjer du i trekket?', 'Heng i kroken heile dagen. Kest no?']),
  go_tre: R('go_tre', ['Bjørka stod der før deg.', 'Rett i grana. Barnaol overalt.', 'Treet vann. Koffør treffa tre?',
    'Skogen tek deg til slutt pao Hodlekve.', 'Kelais klarte du treffa det?', 'Tregrensa var for høg i dag.', 'Gran 1, flygar 0.']),
  go_traakkemaskin: R('go_traakkemaskin', ['Tråkkemaskina preppa deg.', 'Du vart ein del av løypa. Kelais?', 'Ho køyrde, du flaug for lågt.',
    'Ferdig preppa. Fin overflate.', 'Lysa blinka, du såg dei ikkje.', 'Kest gjer du i løypa?', 'Løypemaskina vann, som vanleg.']),
  go_damp: R('go_damp', ['Dampen tok deg.', 'Skorsteinen vann.', 'Varm luft, kalde føter.', 'Damp og slutt. Koffør der?',
    'Søyla blinka før ho kom.', 'Kelais gjekk det? Dampa.', 'Industrien vann i kveld.']),
  etappe1: R('etappe1', ['Fjøra! Baotadn ligg klare.', 'Soli skin over fjorden.', 'Stao no pao, me startar her.',
    'Fjorden ligg blank, baotane ventar.', 'Snøtoppar og saltvatn. Fint.', 'Over Fjøra, forbi kaia pao.', 'Vink til hotellet pao vegen.']),
  etappe2: R('etappe2', ['Inn over husi i sentrum no.', 'Fontenene sprutar for deg.', 'Kafé til venstre, fart til høgre.',
    'Pass pao kommunehuset.', 'Kino i kveld? Fyrst fara ein flytur.', 'Husi i sentrum står tett.', 'Kest skal du kjøpa i sentrum?']),
  etappe3: R('etappe3', ['Stao no pao!', 'Fosshaugane i sikte! Koma igjen!', 'Tribunane ventar pao deg.', 'Campus og stadion. Heimebane.',
    'Her kan du ropa so høgt du vil.', 'Stao no pao, heile vegen!', 'Sognahallen pao sida. Fokus!']),
  etappe4: R('etappe4', ['Over til hi sio: Sørsida.', 'Kvit kyrkje, grøne hagar.', 'Frukthagar so langt du ser. Plukka!',
    'Flyplassen ligg der bak. Ikkje land.', 'Moreller! Berre plukka i veg.', 'Kelais smakar morellene?', 'Sørsida, soli og saft.']),
  etappe5: R('etappe5', ['Hodlekve! Ski pao beina.', 'Maonaskinstur pao E6!', 'Opp E6 til Høgehaug, 980 moh.',
    'Rindabotn: kakao i Dalalåven.', 'Pass pao T-kroken i trekket.', 'Snøfokk! Hald stø kurs.', 'Langrennsløypa ventar. Gjedne!']),
  etappe6: R('etappe6', ['Kvelden kjem over bygdi.', 'Lysa vert tende i sentrum.', 'Skorsteinen rykjer, du flyg.',
    'Skumring, og soli gjeng ned.', 'Siste etappe før ny runde.', 'Tjo-hei, hælane i taket!', 'Snart ein runde til. Orkar du?']),
  kraft: R('kraft', ['Kraft i sekken! Fara no!', 'Regnjakka pao! No toler du eitt.', 'Fruktkorga drar alt til seg. Gjedne!',
    'Fjordbaoten! Gli pao vatnet.', 'Supporterbussen køyrer for deg.', 'Maonaskinstur! Gli i sporet.', 'De tinga og me bringa!']),
  kombo: R('kombo', ['Kombo! Heile rekkja i sekken.', 'Gjedne fleire slike rekkjer!', 'Tre pao rad! Kombo!',
    'Det gjeng som smurt pao no.', 'Kombo! Kelais gjer du det?', 'Rekkje etter rekkje. Imponerande.', 'Spraong gjennom heile rekkja!']),
  kombo_brot: R('kombo_brot', ['Kombo brote. Ein glapp.', 'Der gjekk komboen. Koffør?', 'Du bomma pao ei. Start pao nytt.',
    'Uff, ei rekkje med hol i.', 'Kest skjedde no? Kombo vekk.', 'Bjaongsa gjennom rekkja, du.', 'Ein glipp, og alt er borte.']),
  varsel: R('varsel', ['Varsel! Flytt deg pao augneblinken!', 'Pass pao, noko kjem!', 'Blinkar det, so flytt deg.', 'Kest er det som kjem der?',
    'Merket i kanten betyr: fara vekk!', 'Høyr! Det skrik der borte.', 'Ballen kjem, gjer deg klar!']),
  ny_hinder: R('ny_hinder', ['Ny fare pao vegen!', 'Kest er dette for noko?', 'Den har du ikkje sett før. Kest?', 'Ny type. Ver pao vakt.',
    'Kelais skal du koma forbi den?', 'Eit nytt hinder. Hald avstand.', 'Kefo ein greie er det?']),
  oppdrag: R('oppdrag', ['Oppdrag fullført! Gjedne fleire.', 'Haka av! Stao no pao.', 'Oppdraget er i boks.',
    'Ei stjerne til pao lista.', 'Kest er neste oppdrag?', 'Bra levert. Gjedne ein til.', 'Oppdrag klart. Tjo-hei!']),
  rang: R('rang', ['Ny rang! No kadlar dei deg noko nytt.', 'Opp ein rang. Kelais kjennest det?', 'Rangen stig, og skjerfet òg.',
    'Ny rang, og nytt skjerf pao lager.', 'Snart Fjøralegende, du.', 'Rang opp! Stao no pao!', 'Garderoben har noko nytt pao lager.']),
};
delete ORD.sone_ut;
export const KATEGORIAR = Object.keys(ORD);
export const ALLE = Object.values(ORD).flat();
