/* Profilmezők. Minden mező opcionális, csak a kitöltött jelenik meg.
   q = "Mit kérdezz meg?" javaslatok (interjú-útmutatók témái alapján, magyarra átdolgozva). */
const SECTIONS = [
  { id: 'who', title: 'Ki volt ő?', fields: [
    { k: 'bio', t: 'Röviden: ki volt ő?', type: 'area', rows: 4, q: ['Ha egyetlen mondatban kellene bemutatnod, mit mondanál?', 'Mire emlékeznek róla legszívesebben a családban?'] },
    { k: 'trait', t: 'Milyen ember volt?', type: 'area', q: ['Mi volt rá a legjellemzőbb: egy szokás, mozdulat, mondat?', 'Min tudott nevetni, min haragudott meg?'] },
    { k: 'saying', t: 'Kedvenc mondása', type: 'text', q: ['Volt olyan szólása, amit mindig mondott?'] },
    { k: 'nick', t: 'Becenév, másik név', type: 'text', q: ['Hogyan szólították otthon?', 'Más írásmóddal is szerepel valahol a neve?'] },
    { k: 'birthName', t: 'Leánykori vagy eredeti név', type: 'text', q: ['Változott a neve házasságkor vagy névmagyarosításkor?'] }
  ]},
  { id: 'work', title: 'Munka és tanulás', fields: [
    { k: 'job', t: 'Foglalkozás, szakma', type: 'text', q: ['Mivel foglalkozott, hogyan került a szakmába?', 'Mit szeretett és mit nem a munkájában?'] },
    { k: 'work', t: 'Munkahelyek, beosztás', type: 'area', q: ['Hol dolgozott, milyen beosztásban, meddig?'] },
    { k: 'edu', t: 'Iskolák, végzettség', type: 'area', q: ['Hova járt iskolába, mit tanult?', 'Volt kedvenc tanára vagy tantárgya?'] },
    { k: 'military', t: 'Katonaság, háború', type: 'area', q: ['Volt katona vagy részt vett háborúban? Hol, mikor?', 'Mit mesélt róla, vagy mit nem mesélt?'] }
  ]},
  { id: 'places', title: 'Helyek és életesemények', fields: [
    { k: 'places', t: 'Lakóhelyek', type: 'area', q: ['Hol nőtt fel, milyen volt a ház, az utca?', 'Hova költözött és miért?'] },
    { k: 'tl', t: 'Életesemények (év + mi történt)', type: 'timeline', q: ['Mik voltak a nagy fordulópontok: házasság, költözés, kitelepítés, emigráció, kitüntetés?', 'Melyik történelmi esemény érintette a családot?'] }
  ]},
  { id: 'trad', title: 'Hagyományok és szabadidő', fields: [
    { k: 'faith', t: 'Vallás, ünnepek, hagyományok', type: 'area', q: ['Hogyan ünnepeltek? Volt családi szokás?'] },
    { k: 'recipe', t: 'Kedvenc étel, családi recept', type: 'area', q: ['Mit főzött vagy mit szeretett enni? Megvan a receptje?'] },
    { k: 'hobby', t: 'Hobbi, szenvedély', type: 'area', q: ['Mit csinált szabadidejében?', 'Volt valamije, amit gyűjtött vagy amiben jó volt?'] }
  ]},
  { id: 'mem', title: 'Emlékek', fields: [
    { k: 'story', t: 'Kedvenc történet róla', type: 'area', rows: 5, q: ['Melyik családi történet jut először eszedbe róla?', 'Van fénykép, tárgy vagy levél, ami hozzá köthető?'] },
    { k: 'learn', t: 'Mit tanultál tőle?', type: 'area', q: ['Mit adott tovább a családnak?'] }
  ]},
  { id: 'end', title: 'Életút vége', fields: [
    { k: 'death', t: 'Halál ideje és helye', type: 'text', q: ['Mikor és hol halt meg?'] },
    { k: 'burial', t: 'Temetés, sírhely', type: 'text', q: ['Hol nyugszik: temető, parcella, sírhely?'] }
  ]},
  { id: 'src', title: 'Forrás', fields: [
    { k: 'src', t: 'Honnan tudjuk ezeket?', type: 'area', q: ['Anyakönyv, családi irat, interjú, fénykép hátoldala? Ki mesélte, mikor?'] }
  ]}
];
const FIELD_KEYS = SECTIONS.flatMap(s => s.fields.map(f => f.k));
const PLAN = { launchAllFree: true, tier: 'free', rank: { free: 0, pro: 1, premium: 2 }, features: { tree: 'free', profiles: 'pro', print: 'premium' } };
