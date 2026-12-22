# More address sources: research of 2026-12-22

Research only: no code, data or other docs were changed. Builds on
[frankivsk-villages-plan.md](frankivsk-villages-plan.md) and [khmelnytskyi-more-data-plan.md](khmelnytskyi-more-data-plan.md).

| Question | Answer |
|---|---|
| Івано-Франківськ: village house numbers with coordinates? | **None found. Unknown** for two city sites that could not be read |
| Хмельницький: does the company's form answer for grey houses? | **No** in the sample: 0 of 20 grey houses got a підчерга; 10 of 10 known ones matched |

## 1. Івано-Франківськ

### Checked
| Source | Result |
|---|---|
| [data.gov.ua API](https://data.gov.ua/api/3/action/package_search?q=%D0%86%D0%B2%D0%B0%D0%BD%D0%BE-%D0%A4%D1%80%D0%B0%D0%BD%D0%BA%D1%96%D0%B2%D1%81%D1%8C%D0%BA+%D0%B0%D0%B4%D1%80%D0%B5%D1%81) (26 hits) and the architecture department's sets | Besides the sets already rejected, only school and kindergarten service territories ([one](https://data.gov.ua/dataset/92cdcd04-fe4d-45ab-865b-b6a87621096c), CC BY): addresses without coordinates (first rows of one file read). Village master plans are pictures (JPG, not opened) |
| State address decisions, [e-construction.gov.ua](https://e-construction.gov.ua/document/optype=9) (answers now; 390,282 records for the country) | The one Івано-Франківськ record opened has street, number and plot numbers, **no coordinates**. Placing by plot was already rejected. Its [map](https://e-construction.gov.ua/map/main) opens with a layer of recent building permits, not addresses |
| City page [«Адресний реєстр»](https://dma.if.ua/department/registrs/adresnyi-reyestr/) | Only a link to e-construction, which is now a 404. So is the data.gov.ua set's link (tried only the city page's one) |
| State urban cadastre, [kadastr.gov.ua map](https://kadastr.gov.ua/map_portal) (the city's hearing notices call it the geoportal) | Panels seen: planning documents, admin borders, search by settlement name only. No address layer seen. Not every panel was opened |
| [OpenAddresses, Ukraine](https://github.com/openaddresses/openaddresses/tree/master/sources/ua) | Folders 12, 46, 63 only; none for Івано-Франківськ region (26) |
| [Overture addresses guide](https://docs.overturemaps.org/guides/addresses/) | Does not mention Ukraine. The data itself was not queried |

### Not read
- `smartcity.mvk.if.ua`: Cloudflare check, also on `robots.txt`. Not passed. `mvk.if.ua` left alone, as before.
- `mbk.if.gov.ua` (oblast cadastre geoportal, SOFTPRO): still no connection from this computer.

### By hand, in a normal browser (10 minutes)
1. <https://smartcity.mvk.if.ua/project/161> («ГІС міста»): is there a link to a live map? If so, zoom to a village
   (Крихівці, Микитинці): are there house numbers, a layer list with «адреси» or «будівлі», any export or licence text?
2. <http://mbk.if.gov.ua/>: the same questions; also search «Крихівці, вулиця …» and see whether a house is shown as a point.
3. Send me the map's address. A search snippet says the city GIS is from 2003 and built on orthophotos, so expect little.

### Gain and next step
- **Today: zero.** Ceiling if an exact source appeared: the company lists about 8,000 village houses, and only 1-7% of village
  outlines are coloured. How many of them a source would place is unknown.
- **Recommended:** do the hand check, then ask the city for the address layer with coordinates:
  Департамент містобудування та архітектури, dma.if.mvk@gmail.com, (0342) 53-19-28, вул. Незалежності 9. Otherwise the
  only way is adding numbers to OSM on the spot. Licences: the city's data.gov.ua sets are CC BY.

## 2. Хмельницький: the company's form

### The form
- <https://hoe.com.ua/shutdown/queue>. `robots.txt` answers 404. No login or captcha on the lookup (the page loads reCAPTCHA
  for other forms). No terms of use seen; the footer says «Всі права захищено».
- Four steps: settlement -> street (by typed text) -> the street's **own list of houses** -> answer. A house missing from that
  list cannot be chosen; sending one by hand was not tried. City id 26499.

### Sample
30 addresses from different streets, one request every 2 s or more (about 90 requests), no 403, 429 or check.

| Group | Asked | Got a підчерга | Listed but «-» | Not in the form |
|---|---|---|---|---|
| Grey, street known to us, number not in the PDF | 14 | 0 | 1 | 13 |
| Grey, street not matched | 6 | 0 | 1 | 5 |
| Control (known from the PDF) | 10 | **10, all equal** | 0 | 0 |

- **«-»:** вулиця Якова Гальчевського 9 and вулиця Котляревського 1/1 are in the form, but the answer for hourly outages (ГПВ)
  is «-», and the emergency queue (ГАВ) is empty. It probably means the house is not switched off by schedule. **That is our
  reading**, the page does not say it.
- Not in the form: Леонтовича 2, Львівське шосе 7, Волочиський проїзд 3, Мазура 16/1 (form has 16, 16А, 16/3), Нагірна 29/1
  (29, 29/2), Корольова 1, М. Трублаїні 12, Окинського 12, пров. Кам'янецький 2, Бажана 28-А (28), Героїв Нацгвардії 5/3 (5),
  пров. Г. Мазепи 8, Козацька 32; streets: 7-й проїзд Верейського 12, проїзд Геологів 7/1, Підлісний пров. 1, Локомотивна 10,
  3-тя Отрадна 2 (the form has no such street, or no houses on it).

### The form holds some houses the PDF does not
Counts for the sample streets, form / our reading of the PDF:

| Street | Form | PDF |
|---|---|---|
| Героїв Національної гвардії України | 33 | 5 |
| Гальчевського Якова | 54 | 33 |
| Котляревського | 23 | 0 |
| Львівське шосе | 135 | 127 |

On most other streets the two are equal or differ by one or two. Both «-» houses are on streets in this table, so the
extras **may** be houses outside the hourly schedule. Only those two were asked.

### Gain and next step
- **More підчерги: expect about none.** With 0 of 20, up to about 1 in 6 cannot be ruled out, so at most a few hundred of the
  ~3,100. The sample took one house per street, so it is not weighted by buildings.
- **Recommended: do not collect the ~3,100 lookups.** Close this route for підчерги. Better bets stay the city's register with
  coordinates, and `gis.khm.gov.ua`, which you are checking.
- **Optional, your call:** some grey houses could be labelled «не вимикають за графіком» instead. 2 of 20 is too few to size
  it, and the meaning of «-» would first need confirming with the company (call centre 0 800 50 50 62).

## Not checked
- The two city sites above; the school territories in full; village master plan pictures.
- Хмельницький villages (all 30 addresses are in the city); the form's extra houses; the non-household PDF for the two «-» houses.

## In short
For the villages around Івано-Франківськ I found no open list of house numbers with map positions. Two sites I could not read
are worth ten minutes of your time, and after that writing to the city is the realistic route. In Хмельницький the company's
form does not know the houses we are missing, so it will not turn grey buildings coloured.
