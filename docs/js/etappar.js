// Fjøraflyg v2 – reine data: etappar, stader, mønster, hindertypar, samleobjekt, kraftobjekt, oppdrag og rangar.

// Hindertypar. dødeleg=false for snøfokk. varsel = sekund før typen blir farleg (0 = ingen varsel).
export const HINDER = {
  kran: { namn: 'Byggekrana', del: 'topp', varsel: 0 },
  maase: { namn: 'Måsane', del: 'begge', varsel: 0 },
  mast: { namn: 'Lysmasta', del: 'botn', varsel: 0 },
  flaggstong: { namn: 'Flaggstanga', del: 'botn', varsel: 0 },
  skilt: { namn: 'Skiltet', del: 'topp', varsel: 0 },
  fontene: { namn: 'Fontena', del: 'botn', varsel: 0.8, paa: 1.2, av: 1.2 },
  flomlys: { namn: 'Flomlyset', del: 'spesial', varsel: 1.0, aktiv: 1.2 },
  fotball: { namn: 'Ballen', del: 'prosjektil', varsel: 1.0 },
  maaseflokk: { namn: 'Måseflokken', del: 'prosjektil', varsel: 0.9 },
  fly: { namn: 'Flyet', del: 'prosjektil', varsel: 1.0 },
  tkrok: { namn: 'T-kroken', del: 'topp', varsel: 0 },
  tre: { namn: 'Treet', del: 'botn', varsel: 0 },
  traakkemaskin: { namn: 'Tråkkemaskina', del: 'botn', varsel: 0.8 },
  snoefokk: { namn: 'Snøfokket', del: 'spesial', varsel: 0, ufarleg: true },
  hogspent: { namn: 'Høgspentlina', del: 'botn', varsel: 0 },
  damp: { namn: 'Dampen', del: 'botn', varsel: 0.8, paa: 1.5, av: 1.5 },
};
export const HINDERTYPAR = Object.keys(HINDER);
export const DOEDELEGE = HINDERTYPAR.filter((t) => !HINDER[t].ufarleg); // 15
export const GRUNNTYPAR = ['kran', 'mast', 'maase']; // lov i oppvarming

// Samleobjekt og verdi (tilskodarar)
export const SAMLE = { eple: 10, plomme: 15, skjerf: 20, morell: 50, kakao: 25, snoekrystall: 20, lyspaere: 20 };
// Kraftobjekt: tid i sekund (null = til treff)
export const KRAFT = {
  saft: { tid: 6 }, regnjakke: { tid: null }, fruktkorg: { tid: 8 },
  fjordbaot: { tid: 8 }, supporterbuss: { tid: 5 }, maonaskin: { tid: 6 },
};

// Mønster: kvar streng er éi hindergruppe «topp/botn», «-» = tom del.
// Tillegg: «+prosjektil» (fotball|maaseflokk|fly) og «#spesial:side» (flomlys:t|b, snoefokk:u|n).
const M = (n, ...g) => ({ n, g });

export const ETAPPAR = [
  {
    id: 'fjora', namn: 'Fjøra', banner: 'Etappe 1: Fjøra – baot pao fjorden', lengd: 12000, tid: 'morgon',
    himmel: ['#7FB8DE', '#F4D9B0'], fjell: '#0B3C5D', rygg: '#6FAE4B',
    samle: [['eple', 1]], kraft: ['saft', 'regnjakke', 'fruktkorg', 'fjordbaot'],
    moenster: [
      M(1, 'kran/mast', 'kran/-'), M(1, '-/mast', 'kran/mast'), M(2, 'maase/mast', 'kran/maase'),
      M(2, 'kran/mast', 'maase/-', '-/mast'), M(3, 'maase/maase', 'kran/mast', 'maase/mast'),
      M(3, 'kran/maase', '-/mast', 'kran/mast'), M(4, 'kran/maase', 'maase/mast', 'kran/maase', '-/mast'),
      M(4, 'maase/mast', 'kran/maase', 'maase/mast'), M(5, 'maase/maase', 'maase/maase', 'kran/mast'),
      M(5, 'kran/maase', 'maase/maase', 'kran/mast', 'maase/mast'),
    ],
  },
  {
    id: 'sentrum', namn: 'Sentrum', banner: 'Etappe 2: Sentrum – husi og fontenene', lengd: 11500, tid: 'foremiddag',
    himmel: ['#1E6FA8', '#BFE3F2'], fjell: '#0B3C5D', rygg: '#6FAE4B',
    samle: [['plomme', 0.7], ['eple', 0.3]], kraft: ['saft', 'regnjakke', 'fruktkorg', 'fjordbaot'],
    moenster: [
      M(1, 'kran/flaggstong', 'kran/-'), M(1, '-/flaggstong', 'kran/mast'), M(2, 'skilt/flaggstong', 'kran/-'),
      M(2, 'kran/fontene', '-/flaggstong'), M(3, 'skilt/fontene', 'kran/flaggstong', 'maase/-'),
      M(3, 'skilt/mast', 'kran/fontene'), M(4, 'skilt/flaggstong', 'kran/fontene', 'skilt/maase'),
      M(4, 'maase/fontene', 'skilt/flaggstong', 'kran/fontene'), M(5, 'skilt/fontene', 'skilt/fontene', 'kran/flaggstong'),
      M(5, 'kran/fontene', 'skilt/maase', 'skilt/fontene', 'kran/flaggstong'),
    ],
  },
  {
    id: 'fosshaugane', namn: 'Fosshaugane', banner: 'Etappe 3: Fosshaugane – Stao no pao!', lengd: 12500, tid: 'kampdag',
    himmel: ['#3F8FD0', '#F4F8FB'], fjell: '#0B3C5D', rygg: '#6FAE4B',
    samle: [['skjerf', 0.8], ['eple', 0.2]], kraft: ['saft', 'regnjakke', 'supporterbuss'],
    moenster: [
      M(1, 'kran/mast', '-/mast'), M(1, '-/mast', 'kran/mast'), M(2, '#flomlys:t', '-/mast'),
      M(2, 'kran/mast+fotball', '-/mast'), M(3, '#flomlys:b', 'kran/mast', '-/mast+fotball'),
      M(3, '#flomlys:t', 'kran/mast+fotball'), M(4, 'kran/mast+fotball', '#flomlys:b', 'maase/mast'),
      M(4, '#flomlys:t', '-/mast+fotball', 'kran/mast'), M(5, '#flomlys:b', 'kran/mast+fotball', '#flomlys:t'),
      M(5, 'maase/mast+fotball', '#flomlys:t', 'kran/mast+fotball'),
    ],
  },
  {
    id: 'sorsida', namn: 'Sørsida', banner: 'Etappe 4: Sørsida – soli og moreller', lengd: 12000, tid: 'ettermiddag',
    himmel: ['#6E8FC4', '#FF8A1F'], fjell: '#0B3C5D', rygg: '#6FAE4B',
    samle: [['eple', 0.8], ['morell', 0.2]], kraft: ['saft', 'regnjakke', 'fruktkorg'],
    moenster: [
      M(1, 'kran/mast', '-/flaggstong'), M(1, 'maase/-', 'kran/mast'), M(2, 'kran/mast+maaseflokk', '-/mast'),
      M(2, '-/flaggstong+fly', 'kran/mast'), M(3, 'maase/mast+maaseflokk', 'kran/flaggstong'),
      M(3, 'kran/mast+fly', 'maase/flaggstong', '-/mast'), M(4, 'kran/maase+maaseflokk', 'maase/mast', 'kran/flaggstong'),
      M(4, '-/mast+fly', 'kran/maase+maaseflokk', '-/mast'), M(5, 'maase/maase+maaseflokk', 'kran/mast+fly', 'maase/flaggstong'),
      M(5, 'kran/flaggstong+maaseflokk', 'maase/mast', 'kran/maase+fly'),
    ],
  },
  {
    id: 'hodlekve', namn: 'Hodlekve', banner: 'Etappe 5: Hodlekve – maonaskinstur pao E6', lengd: 13000, tid: 'vinter',
    himmel: ['#9CC9E6', '#F4F8FB'], fjell: '#BFE3F2', rygg: '#1F4D3A',
    samle: [['snoekrystall', 0.7], ['kakao', 0.3]], kraft: ['saft', 'regnjakke', 'maonaskin'],
    moenster: [
      M(1, 'tkrok/tre', '-/mast'), M(1, '-/tre', 'kran/mast'), M(2, 'tkrok/-', '-/tre', '#snoefokk:u'),
      M(2, 'tkrok/traakkemaskin', '-/tre'), M(3, '#snoefokk:n', 'tkrok/tre', '-/traakkemaskin'),
      M(3, 'tkrok/mast', '#snoefokk:u', '-/tre'), M(4, 'tkrok/traakkemaskin', '#snoefokk:n', 'tkrok/tre'),
      M(4, '-/tre', 'tkrok/traakkemaskin', '#snoefokk:u', 'tkrok/tre'), M(5, 'tkrok/tre', '#snoefokk:n', 'tkrok/traakkemaskin', 'tkrok/tre'),
      M(5, '#snoefokk:u', 'tkrok/traakkemaskin', 'tkrok/tre', '#snoefokk:n'),
    ],
  },
  {
    id: 'industri', namn: 'Industri og kveld', banner: 'Etappe 6: Kveld – tjo-hei, hælane i taket og tennene i veggen', lengd: 11000, tid: 'kveld',
    himmel: ['#3A2E5A', '#FF8A1F'], fjell: '#0B3C5D', rygg: '#1F4D3A',
    samle: [['lyspaere', 1]], kraft: ['saft', 'regnjakke'],
    moenster: [
      M(1, 'kran/hogspent', '-/mast'), M(1, 'kran/mast', '-/hogspent'), M(2, 'kran/damp', '-/hogspent'),
      M(2, '-/damp', 'kran/mast'), M(3, 'kran/hogspent', 'maase/damp', 'kran/mast'),
      M(3, 'kran/damp', 'kran/hogspent'), M(4, 'kran/damp', '-/hogspent', 'kran/damp', 'maase/mast'),
      M(4, 'maase/hogspent', 'kran/damp', 'kran/mast'), M(5, 'kran/damp', 'kran/damp', 'kran/hogspent', 'maase/damp'),
      M(5, 'kran/hogspent', 'kran/damp', 'maase/hogspent'),
    ],
  },
];
export const LOOP_LENGD = ETAPPAR.reduce((a, e) => a + e.lengd, 0); // 72 000

// Stader (stadlag-koordinatar: 0,6 × verdskoordinat). dx frå starten av etappa i stadlaget.
const ST = (id, namn, etappe, dx, skilt = true) => ({ id, namn, etappe, dx, skilt });
export const STADER_DATA = [
  ST('fjord', 'Sogndalsfjorden', 0, 700), ST('dampskipskaien', 'Dampskipskaien', 0, 1500), ST('hofslund', 'Hofslund Fjord Hotel', 0, 2300),
  ST('baardsen', 'Gjest Baardsen-statuen', 0, 3100), ST('smahus', 'Småhus ved Fjøra', 0, 3900),
  ST('sentrumspark', 'Sentrumsparken', 1, 700), ST('krydder', 'Kafé Krydder', 1, 1500), ST('kommunehuset', 'Kommunehuset', 1, 2300),
  ST('kulturhuset', 'Kulturhuset', 1, 3100), ST('meieriet', 'Meieriet', 1, 3900),
  ST('fosshaugane', 'Fosshaugane', 2, 1200), ST('staonopao', 'Stao no pao', 2, 2700), ST('sognahallen', 'Sognahallen', 2, 4200),
  ST('stedje', 'Stedje kyrkje', 3, 900), ST('frukthagar', 'Frukthagane', 3, 2300), ST('haukasen', 'Sogndal lufthamn', 3, 3900),
  ST('rindabotn', 'Rindabotn', 4, 700), ST('holentrekket', 'Holentrekket', 4, 1400), ST('neumantrekket', 'Neumantrekket', 4, 2100),
  ST('hodlekvetrekket', 'Hodlekvetrekket', 4, 2800), ST('dalalaaven', 'Dalalåven', 4, 3500), ST('slalombakkar', 'Slalombakkane', 4, 4200),
  ST('langrennsstadion', 'Langrennsstadion og lysløype', 4, 4900), ST('ryssete', 'Ryssete', 4, 5600),
  ST('hoegehaug', 'Høgehaug (980 moh.) via «E6»', 4, 6300), ST('kalvavatni', null, 4, 7000, false),
  ST('lerum', 'Industribygg', 5, 1200), ST('sentrumslys', 'Sentrumslys', 5, 3000),
];

// Oppdrag: type etappe|samle|rekkje|utantreff|kraft|kombo3|nesten|tilsk. ein = må skje i éin tur.
const O = (id, tekst, type, maal, stj, ein, arg = null) => ({ id, tekst, type, maal, stjerner: stj, einTur: ein, arg });
export const OPPDRAG = [
  O('o01', 'Kom deg til Sentrum pao éin tur', 'etappe', 2, 1, true),
  O('o02', 'Plukk 40 eple – berre aa finna dei', 'samle', 40, 1, false, 'eple'),
  O('o03', 'Ta 3 rekkjer heilt utan glipp', 'rekkje', 3, 1, true),
  O('o04', 'Fly 400 m utan treff', 'utantreff', 400, 1, true),
  O('o05', 'Ta eitt kraftobjekt', 'kraft', 1, 1, true),
  O('o06', 'Kom deg til Fosshaugane – Stao no pao', 'etappe', 3, 2, true),
  O('o07', 'Samla 10 skjerf pao tribuna', 'samle', 10, 2, false, 'skjerf'),
  O('o08', 'Nå kombo ×3', 'kombo3', 1, 2, true),
  O('o09', 'Suse forbi 5 hinder pao ein hårsbreidd', 'nesten', 5, 2, false),
  O('o10', 'Få 2 000 tilskodarar pao éin tur', 'tilsk', 2000, 1, true),
  O('o11', 'Ta 3 moreller pao éin tur', 'samle', 3, 3, true, 'morell'),
  O('o12', 'Kom til Hodlekve og ta ein maonaskinstur pao E6', 'etappe', 5, 3, true),
  O('o13', 'Plukk 25 plommer i sentrum', 'samle', 25, 2, false, 'plomme'),
  O('o14', 'Ta 6 heile rekkjer pao éin tur', 'rekkje', 6, 2, true),
  O('o15', 'Fly 1 000 m utan treff', 'utantreff', 1000, 3, true),
  O('o16', 'Drikk kakao frå Dalalåven 5 gonger', 'samle', 5, 2, false, 'kakao'),
  O('o17', 'Få 4 000 tilskodarar pao éin tur', 'tilsk', 4000, 2, true),
  O('o18', 'Ta 3 kraftobjekt – de tinga og me bringa', 'kraft', 3, 2, false),
  O('o19', 'Samla 15 snøkrystallar', 'samle', 15, 2, false, 'snoekrystall'),
  O('o20', 'Kom til kvelds – tjo-hei, hælane i taket og tennene i veggen', 'etappe', 6, 3, true),
  O('o21', 'Tenn 20 lyspærer', 'samle', 20, 2, false, 'lyspaere'),
  O('o22', 'Nesten-treff 15 gonger – bjaongsa deg forbi', 'nesten', 15, 3, false),
  O('o23', 'Få 7 025 tilskodarar – rekorden frå 1976', 'tilsk', 7025, 3, true),
  O('o24', 'Kombo ×3 to gonger – gjedne fleire', 'kombo3', 2, 3, false),
  O('o25', 'Fly over til hi sio: nå runde 2', 'etappe', 7, 3, true),
  O('o26', 'Spraong gjennom 10 heile rekkjer', 'rekkje', 10, 3, false),
];

// Rangar etter stjerner, med kosmetikk som blir låst opp
export const RANGAR = [
  { namn: 'Benkevarmar', stjerner: 0, laaser: { type: 'skjerf', id: 'raud', farge: '#C8372D' } },
  { namn: 'Ballhentar', stjerner: 3, laaser: { type: 'jetpack', id: 'oransje', farge: '#FF8A1F' } },
  { namn: 'Supporter', stjerner: 7, laaser: { type: 'skjerf', id: 'blaa', farge: '#1E6FA8' } },
  { namn: 'Trommeslagar', stjerner: 12, laaser: { type: 'flamme', id: 'kvit', farge: '#F4F8FB' } },
  { namn: 'Tribunesjef', stjerner: 18, laaser: { type: 'jetpack', id: 'gran', farge: '#1F4D3A' } },
  { namn: 'Kaptein', stjerner: 26, laaser: { type: 'skjerf', id: 'morell', farge: '#8E1B2E' } },
  { namn: 'Heimehelt', stjerner: 36, laaser: { type: 'flamme', id: 'isblaa', farge: '#BFE3F2' } },
  { namn: 'Fjøralegende', stjerner: 50, laaser: { type: 'jetpack', id: 'gull', farge: '#E8D9B0' } },
];
export const KOSMETIKK_STD = { skjerf: 'raud', jetpack: 'djup', flamme: 'oransje' };
export const KOSMETIKK_GRUNN = { skjerf: { raud: '#C8372D' }, jetpack: { djup: '#0B3C5D' }, flamme: { oransje: '#FF8A1F' } };
