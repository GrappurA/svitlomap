# A cheap phone for the Вінниця fetcher (searched 2026-12-27)

Job: run `npm run outages -- --loop` in Termux, 24/7, on home Wi-Fi and a charger. No SIM, camera or good screen needed.

## Pick

**Xiaomi Redmi 4X 2/16 from the Полтава seller with several phones: about 365 UAH delivered**
(250 + 90 Нова пошта + 25 OLX fee). If the seller wants the 300 UAH shown in the title, about 415 UAH.
[Listing](https://www.olx.ua/d/uk/obyavlenie/xiaomi-redmi-4x-16gb-IDZD4Q1.html).

Doubts: the title says 300 and the text says «каждый по 250»; «батареи нормальные» is the seller's word; a Mi account lock is
not mentioned; MIUI kills background apps hard and needs setting up. Ask the questions below first.

**If those answers are bad:** the Redmi 4X 3/32 for 500 UAH (candidate 2).

An old phone at home (yours or family) would do for 0 UAH if it has Android 7 or newer, 2 GB RAM, working Wi-Fi and a flat battery.

## Requirements

| What | Minimum | Status |
|---|---|---|
| Android | 7.0 | Confirmed: [Termux README](https://github.com/termux/termux-app/blob/master/README.md) gives full package support from Android 7 |
| CPU | 32-bit ARM is enough | Confirmed: the [Termux `arm` package index](https://packages.termux.dev/apt/termux-main/dists/stable/main/binary-arm/Packages) has `nodejs-lts` 24.24.0; 64-bit works too |
| Node | 24.12 or newer in the 24 line | Confirmed: [type stripping is stable from 24.12](https://nodejs.org/docs/latest-v24.x/api/typescript.html), so `fetch.ts` needs no build |
| RAM | 2 GB; 1 GB as a last resort | **My estimate.** Termux states no figure; Node with this script should need about 100 MB |
| Free storage | 1-2 GB | **My estimate.** Termux itself is about 180 MB (README); `nodejs-lts` about 35 MB installed, `npm` 18 MB, `git` 24 MB, plus libraries and the repo |

Not tested on any phone. Also:
- Node does [not list Android as a supported platform](https://github.com/nodejs/node/blob/v24.x/BUILDING.md), and 32-bit ARM Linux is
  «experimental» in Node 24. Termux builds and patches its own package.
- Android 12 and newer can kill Termux's child processes ([README](https://github.com/termux/termux-app/blob/master/README.md)).
  Android 7-11 avoids this, so an older phone is a plus.
- Install with `npm ci --omit=dev --ignore-scripts`. A full install pulls `wrangler`, which I expect to fail on Android (not tried).
- Install Termux from F-Droid or GitHub, not Google Play. Add [Termux:Boot](https://github.com/termux/termux-boot) from the same
  source and start the boot script with `termux-wake-lock`.

### What matters in a used phone
- **Battery flat, not swollen.** It will sit on a charger for months. A swollen or badly worn one is a fire risk: do not take it.
- Wi-Fi connects and stays connected; the charging socket holds the cable.
- Factory reset done, no Google account, Mi account or screen lock left.
- Touch works (a cracked screen is fine).
- Background killing, by [dontkillmyapp.com](https://dontkillmyapp.com/) (5 is worst): Xiaomi, Samsung, Huawei 5; Meizu 4;
  Motorola 3; Nokia 0. For Xiaomi turn on autostart, «No restrictions» for battery, and lock Termux in Recents
  ([steps](https://dontkillmyapp.com/xiaomi)).

## Candidates

All on OLX, each page opened and shown active on 2026-12-27. Specs are the listing's own unless marked. **I did not look at the photos.**
Totals assume OLX Доставка by Нова пошта to a branch in another city: 90 UAH
(up to 2 kg) plus the «Безпечна угода» fee (25 UAH under 500, 35 UAH from 500). Both come from a search summary of
[OLX tariffs](https://help.olx.ua/olxuahelp/s/article/%D1%82%D0%B0%D1%80%D0%B8%D1%84%D0%B8-%D0%BD%D0%BE%D0%B2%D0%B0-%D0%BF%D0%BE%D1%88%D1%82%D0%B0-%D1%83%D0%BA%D1%80%D0%BF%D0%BE%D1%88%D1%82%D0%B0-%D1%82%D0%B0-meest-express-%D0%B4%D0%BB%D1%8F-olx-%D0%B4%D0%BE%D1%81%D1%82%D0%B0%D0%B2%D0%BA%D0%B0-V22)
and the [fee article](https://help.olx.ua/olxuahelp/s/article/%D1%89%D0%BE-%D1%82%D0%B0%D0%BA%D0%B5-%D1%81%D0%B5%D1%80%D0%B2%D1%96%D1%81-%D0%B1%D0%B5%D0%B7%D0%BF%D0%B5%D1%87%D0%BD%D0%B0-%D1%83%D0%B3%D0%BE%D0%B4%D0%B0-%D0%B2-olx-%D0%B4%D0%BE%D1%81%D1%82%D0%B0%D0%B2%D0%BA%D0%B0-V3)
(the page did not load directly), so check at checkout. Cash on delivery adds about 2% + 20 UAH.

| # | Phone | Android | CPU | RAM / storage | Price → total | Condition | City |
|---|---|---|---|---|---|---|---|
| 1 | [Redmi 4X](https://www.olx.ua/d/uk/obyavlenie/xiaomi-redmi-4x-16gb-IDZD4Q1.html) (also 4A) | 6 → 7.1 | Snapdragon 435, 64-bit (*) | 2 / 16 | 250 (title 300) → 365-415 | Cracked screens, touch works, «все рабочие, батареи нормальные»; several units | Полтава |
| 2 | [Redmi 4X](https://www.olx.ua/d/uk/obyavlenie/prodam-svy-haomi-redmi-4x-3-32-ID11Vffp.html) | 6 → 7.1 | as above (*) | 3 / 32 | 500, negotiable → 625 | «Повністю робочий», scratches, battery 80-84%, was repaired; cable and case | Тересва |
| 3 | [ZTE A6 Lite](https://www.olx.ua/d/uk/obyavlenie/zte-a6-lite-2-16-android-7-ID10ZSKd.html) | 7 | not stated | 2 / 16 | 300 → 415 | «Все работает на 100%», touch works everywhere; battery not mentioned; ad from 2 December | Одеса |
| 4 | [Samsung Galaxy J6](https://www.olx.ua/d/uk/obyavlenie/samsung-galaxy-j6-3-32-ID11UjaB.html) | 10 | Exynos 7870 (*) | 3 / 32 | 700 → 825 | Fully working, broken glass, battery 80-84%, seller's warranty, OLX delivery only | Чабани |
| 5 | [Redmi 4X](https://www.olx.ua/d/uk/obyavlenie/redmi-4x-3-32-robochiy-ID11VymE.html) | 6 → 7.1 | as above (*) | 3 / 32 | 270, negotiable → 385 | Broken screen, **bad battery** (below 70%, shuts off under 30%): take it only if you will replace the battery | Хмельницький |

(*) From model specs, not from the listing. Android versions: [Redmi 4X](https://www.gsmarena.com/xiaomi_redmi_4_(4x)-8608.php) and
[J6](https://www.gsmarena.com/samsung_galaxy_j6-9203.php), both seen as search summaries; the chips are from my own knowledge or those summaries.

Also seen: [Galaxy J4+ 3/16](https://www.olx.ua/d/uk/obyavlenie/samsung-galaxy-j4-plus-ID11VrVa.html), 735 (about 860 delivered),
new battery, screen intact, Херсон. Under 900 but not by much.

## Models worth watching for

Prices seen in these listings for working units, cracked or worn:

| Model | Android | Seen at, UAH |
|---|---|---|
| Redmi 4X, Redmi 4A | 7.1 after update | 230-550 |
| Redmi 5A | 7.1 or newer (my knowledge) | 500-740 |
| Samsung J6, J6+ | 8-10 | 450-700 |
| Samsung J4, J4+ | 8-10 (J4+: 8.1 → 9) | 350-750 |
| Samsung J5 2017 | 7-9 (my knowledge) | 400-690 |
| Nokia 3 (kills apps least) | 7-9 (my knowledge) | about 425 with a broken display |

Skip: Redmi Go and other 1 GB phones (400+ anyway), anything «на запчастини», ads with «помилка», «прошивка» or «bypass».

## Where I looked, and searching by hand
- **OLX**: category pages only; its `robots.txt` closes search pages and `?q=` addresses, which I did not open.
  By hand: Телефони та аксесуари → Мобільні телефони, ціна 200-600, стан «Вживане», пошук `redmi 4x`, `redmi 4a`,
  `samsung j4`, `samsung j6`, sorted by newest.
- **Rozetka**: answered 403 to my `robots.txt` request, so I left it. By hand: `смартфон б/у 2 ГБ`, cheapest first, filter «Вживаний».
- **Prom**: not searched (OLX had enough). By hand: `смартфон б/у Android`, price up to 700.
- **Refurbished shops**: Jabko's used phones start at about 3 699 UAH (search result title). Nothing there fits.

## Questions for the seller (Ukrainian)

1. Телефон ще є? Яка саме ціна: 250 чи 300 грн?
2. Яка версія Android? Надішліть, будь ласка, фото екрана «Про телефон» (модель, Android, оперативна пам'ять).
3. Чи зроблено скидання до заводських налаштувань? Чи вийшли з Google та Mi-акаунта, чи немає пароля?
4. Чи не здута батарея? Чи не відходить кришка або екран? Скільки телефон тримає заряд?
5. Чи стабільно працює Wi-Fi? Можна коротке відео, як відкривається сайт?
6. Чи нормально заряджається, чи не випадає кабель?
7. Чи не перезавантажується і не вимикається сам? Чи працює сенсор по всьому екрану та кнопка увімкнення?
8. Чи відправите через OLX Доставку з оглядом на пошті?

Pay through OLX Доставка or on delivery, not by transfer to a card. Test the phone at the post office.
