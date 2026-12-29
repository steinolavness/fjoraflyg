// Fjøraflyg – replikkar (rein data). id = "kategori:nr"; rekkjefølgja skal ikkje endrast.
// sikker:false = dialektform eller formulering som bør kontrollerast av ein lokalkjend.
const R = (kat, liste) => liste.map(([tekst, sikker = true], i) => ({ id: `${kat}:${i + 1}`, tekst, sikker }));

export const ORD = {
  start: R('start', [
    ['Stao no pao! Fjøra ventar.'], ['No skal det flygast, ikkje gåast.'], ['Ut av sofaen og opp i lufta.'],
    ['Fjorden ligg blank. Lufta òg.'], ['Hald fast i sekken og i håpet.'], ['Ein tur over Fjøra. Kva kan gå gale?'],
    ['Klar, ferdig, saft!'], ['No må du fara, det er kamp i dag.', false],
  ]),
  mynt: R('mynt', [
    ['Eple! Sogn leverer.'], ['Eit eple om dagen held måsen unna.'], ['Frisk frukt i full fart.'],
    ['Raudt og godt, rett frå hagen.'], ['Den sat laust, den der.'], ['Nok eit eple i sekken.'],
    ['Fruktbygd, fruktbygd, fruktbygd.'], ['Det er berre å finna fleire.', false],
  ]),
  lag_blir_med: R('lag_blir_med', [
    ['Nok ein som vil vere med på laget.'], ['Ein til på laget! Skjerfet på.'], ['Laget veks. Tribuna òg.'],
    ['Han kom frå kiosken og blei med.'], ['Supporterane flyg no òg, ja.'], ['Meir folk i lufta enn på benken.'],
    ['Ho hang seg på. Sjølvsagt.'],
  ]),
  lag_fell_ut: R('lag_fell_ut', [
    ['Han gjekk heim til mor.'], ['Der datt det ein av laget.'], ['Ein mindre på laget. Uff.'],
    ['Ho fekk nok for i dag.'], ['Han tok baoten heim i staden.'], ['Laget krympar. Hald stø kurs.'],
    ['Ein supporter i fjorden. Han symjer.'],
  ]),
  nesten_treff: R('nesten_treff', [
    ['Huff, det var nære!'], ['Den var tett. Pust no.'], ['Ein centimeter frå skandale.'],
    ['Søren, det suste i skjerfet.'], ['Flaks er òg ein ferdigheit.'], ['Det der får du ikkje gjere igjen.'],
    ['Mor ville ikkje ha sett på det.'],
  ]),
  saft: R('saft', [
    ['Saft i tanken! Full fres.'], ['Raud saft, dobbel lukke.'], ['No går det på saft og mot.'],
    ['Saftturbo! Hald deg fast.'], ['Heimelaga drivstoff.'], ['Det smakar sommar og fart.'],
    ['Dobbelt opp med eple no!'],
  ]),
  meter: R('meter', [
    ['Lang tur, og ikkje sliten enno.'], ['Meter for meter mot rekorden.'], ['Dette er lenger enn til kiosken.'],
    ['Fjøra er lang når ein flyg.'], ['Du har flydd forbi fleire baotar.', false], ['Hald fram, det går fint no.'],
    ['Meir luft under sekken!'],
  ]),
  publikum: R('publikum', [
    ['Tribuna fyller seg på.'], ['Folk strøymer til Fosshaugane.'], ['Høyr korleis dei syng!'],
    ['Det er kø ved inngangen no.'], ['Stao no pao, seier heile tribuna.'], ['Fleire skjerf enn skyer i dag.'],
    ['Publikum står på beina.'],
  ]),
  rekord: R('rekord', [
    ['Ny rekord! Stao no pao!'], ['Rekord! Dette blir det snakka om.'], ['Ny rekord. Ingen måse stoppa deg.'],
    ['Rekord, og det før kveldsmaten.'], ['Gamle rekorden gjekk heim til mor.'], ['Rekorden er din. Ta ein runde til.'],
    ['Ny bestenotering over Fjøra!'],
  ]),
  go_maase: R('go_maase', [
    ['Måsen tok den. Som vanleg.'], ['Måsen vann. Igjen.'], ['Det var måsen sitt luftrom.'],
    ['Måsen har ikkje sertifikat heller.'], ['Slått ut av ein fugl. Klassikar.'], ['Måsen skrik siger over Fjøra.'],
    ['Fjøra 1, du 0. Helsing måsen.'],
  ]),
  go_kran: R('go_kran', [
    ['Krana stod der før deg.'], ['Byggjeplassen vann den duellen.'], ['Det var ikkje kranføraren sin feil.'],
    ['Kran mot flygar. Krana vann.'], ['Hjelm hadde vore lurt.'], ['Sogndal byggjer, du krasjar.'],
    ['Krana rørte seg ikkje ein millimeter.'],
  ]),
  go_mast: R('go_mast', [
    ['Lysmasta lyste, du såg ho ikkje.'], ['Masta stod stille. Du gjorde ikkje.'], ['Det var lys nok til å sjå ho.'],
    ['Rett i masta. Det skjer.'], ['Lysmasta 1, flygaren 0.'], ['Ho står der kvar kamp, masta.'],
    ['Ein lysande avslutning.'],
  ]),
  go_flaggstong: R('go_flaggstong', [
    ['Stonga stod rett. Du gjorde ikkje.'],
    ['Flagget vaiar. Du dett.'], ['Det var ikkje flaggdag for deg.'], ['Rett i stonga. Heilt rett.'],
    ['Flaggstonga vann på teknikken.'], ['Heis flagget på halv stong.'], ['Stonga var der først.'],
  ]),
  go_hogspent: R('go_hogspent', [
    ['Det sa pang i høgspentlina.'], ['Straumen var ikkje på di side.'], ['Høgspent og lågt flydd.'],
    ['Lina heldt. Du gjorde ikkje.'], ['Ein sjokkerande slutt.'], ['Hald deg unna lina neste gong.'],
    ['Kraftlina vann. Kraftig.'],
  ]),
  sone1: R('sone1', [
    ['Fjorden ligg der, blank og kald.'], ['Snøtoppar og saltvatn. Fint.'], ['Over Fjøra, forbi kaia.'],
    ['Sjå ned: baotar på fjorden.', false], ['Her luktar det fjord.'], ['Første etappe: vatn og vind.'],
    ['Vink til hotellet på vegen.'],
  ]),
  sone2: R('sone2', [
    ['Inn over sentrum no.'], ['Fontenene sprutar for deg.'], ['Kafé til venstre, fart til høgre.'],
    ['Pass på kommunehuset.'], ['Kino i kveld? Først ein flytur.'], ['Forbi meieriet i full fart.'],
    ['Sentrum ser lite ut frå lufta.'],
  ]),
  sone3: R('sone3', [
    ['Stao no pao!'], ['Fosshaugane i sikte!'], ['Tribunane ventar på deg.'],
    ['Campus og stadion. Heimebane.'], ['Her er det lov å rope høgt.'], ['Stao no pao, heile vegen!'],
    ['Sognahallen på sida. Fokus!'],
  ]),
  sone4: R('sone4', [
    ['Over til Sørsida.'], ['Kvit kyrkje, grøne hagar.'], ['Frukthagar så langt du ser.'],
    ['Flyplassen ligg der bak. Ikkje land.'], ['Fly og flygar, side om side.'], ['Eple til venstre, eple til høgre.'],
    ['Sørsida, sola og saft.'],
  ]),
  sone5: R('sone5', [
    ['Kvelden kjem over Sogndal.'], ['Lysa blir tende i sentrum.'], ['Skorsteinen rykjer, du flyg.'],
    ['Skumring over fjorden.'], ['Siste etappe før ny runde.'], ['Kveldsflyging er best.'],
    ['Snart ein runde til. Orkar du?'],
  ]),
};

export const KATEGORIAR = Object.keys(ORD);
