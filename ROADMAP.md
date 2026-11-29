# Csizi családfa – terv és állapot

Címkék: **[Biztos]** ellenőrzött tény, **[Valószínű]** erős következtetés, **[Feltételezés]** javaslat, még nincs eldöntve.

## 1. Mi működik most (v3, ingyenes)
- Családfa a PDF-ből leolvasva (159 személy), kereshető, nagyítható, mobilbarát.
- Profilok: minden személyhez kitölthető mezők, csak a kitöltöttek jelennek meg. Fénykép, életesemény-lista, „Mit kérdezz meg?” javaslatok, kérdéslista másolása.
- Szerepek (Claude Artifact tárolással): a **szerkesztő** (Share menüben Editor/Owner) ír, az **olvasó** csak lát. Bejelentkezés nélküli látogató profilt nem lát.
- Adatvédelem: a nem elhunyt, hozzájárulás nélküli profil külön gyűjteményben (`profilesPrivate`) van, amit csak szerkesztők olvashatnak. Ez szabályokkal kikényszerített, nem csak a felületen rejtett.
- A `PLAN` kapcsoló (`src/fields.js`) készen áll a csomagokra. Most `launchAllFree: true`, minden ingyenes.

## 2. Mezők forrása
- [Biztos] A témák (gyerekkor, családi háttér, iskola, munka, történelmi események) és a tippek (idős rokonokkal kezdeni, rövid alkalmak, fotók segítenek) a keresési kivonatok szerint a Family Tree Magazine, MyHeritage, Genealogy.com és NEHGS útmutatóiból származnak.
- [Biztos] A GEDCOM 7 névtípusai: AKA, BIRTH, MAIDEN, MARRIED, PROFESSIONAL (becenév, leánykori név mezők indoka). Az RESI, FACT, EVEN, CENS, NCHI általános esemény/attribútum címkék.
- Nem sikerült: a UCLA és a Smithsonian oldal, valamint a GEDCOM egyéni címkelistája nem volt elérhető a környezetből. A mezőlista ezért saját összeállítás, nem szabványos export.

## 3. Csomagok [Feltételezés]
| | Ingyenes | Pro | Premium |
|---|---|---|---|
| Családfa felvitele, keresés | igen | igen | igen |
| Profilok, fényképek | – | igen | igen |
| Nyomdakész PDF | – | – | igen |
Most minden ingyenes. A kapuzás egyetlen helyen (`feat()`) van a kódban.

## 4. Célarchitektúra (önálló app) [Feltételezés]
Az Artifact tárolás jó teszt- és családi használatra, de a „bárki feltölthet saját családot, fizet, ajándékoz” termékhez saját háttér kell.
- Bejelentkezés + adatbázis + fájltár: Supabase (Auth, Postgres sorszintű jogosultsággal, Storage).
- Fizetés: Stripe Checkout (kártya), webhook hozza létre az előfizetést és az ajándékkódot. Magyar fizetési módokhoz (Barion, SimplePay) külön vizsgálat kell.
- Táblák vázlata: `trees`, `people`, `families`, `profiles`, `members(tree_id, user_id, role)`, `subscriptions`, `gift_codes`.
- Adatbeolvasás: PDF/kép feltöltés, Claude-os kiolvasás, **emberi jóváhagyással**. Mint ezen a példán, a gépi leolvasás hibázhat. GEDCOM import/export is hasznos lenne [Valószínű].

## 5. Ajándékkód
- Két fajta: ingyenes ajándék (te generálod) és fizetős ajándék (valaki megvásárolja).
- Kódot csak a szerver állít elő és ellenőriz. Kliensoldali ellenőrzés megkerülhető.
- Tárolás: a kód hash-e, típus, csomag, időtartam, lejárat, beváltó, beváltás ideje. Egyszer használható, próbálkozás-korlátozással.
- Fizetős ajándék: fizetés → webhook → kód létrejön → e-mailben megy az ajándékozónak.

## 6. Nyomdakész PDF [Valószínű, nyomdával egyeztetendő]
- Méretválasztó: A4, A3, A2, A1, Letter, Tabloid, egyedi (mm). Álló/fekvő.
- Kiadványtípusok: poszter (egy lapos fa), könyv (profiloldalak + fa), kártyák.
- Nyomdai elemek: 3 mm kifutó, vágójelek, 300 dpi képek, beágyazott betűk. CMYK/PDF-X a nyomdától függ.
- Technika: szerveroldali renderelés (Chromium PDF) vagy PDF-könyvtár beágyazott TTF betűvel. A böngésző PDF-je RGB, CMYK-hoz külön lépés kell.

## 7. Adatvédelem (GDPR)
- [Biztos, kivonatok alapján] A GDPR az élő személyeket védi, az elhunytakat általában nem. A genealógiai oldalak (Ancestry, Genealogy Online) az élő személyeket alapból elrejtik vagy kihagyják, a nyilvános közzétételhez hozzájárulás kell.
- Nem jogi tanács. Éles szolgáltatás előtt adatvédelmi tájékoztató és jogi ellenőrzés kell.
- A jelenlegi alapértelmezés: élő vagy ismeretlen státuszú profil csak szerkesztőknek látszik.

## 8. Nyitott döntések
1. Háttérrendszer: Supabase + Stripe jó irány?
2. Csomagárak és mi tartozik Pro/Premiumba.
3. Nyomdai partner és a kért formátumok (A-sorozat, egyedi, kötött könyv).
4. Hogyan töltenek fel adatot: PDF/kép beolvasás, kézi, GEDCOM?
