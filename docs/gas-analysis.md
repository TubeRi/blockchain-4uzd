# DApp transakcijų ir „gas“ sąnaudų analizė

## Kaip pakartoti matavimą

Projekto aplanke paleiskite `node src/delivery.mjs gas`. Reikia „Node.js“, „Anvil“ ir „Forge“. Demonstracinio tinklo ar „MetaMask“ paleisti nereikia.

[Matavimo programa](../tests/gas.mjs) naudoja laikiną vietinį „Anvil“ tinklą (ID 1337), „Solidity“ 0.8.28 ir tą pačią „Delivery“ sutartį kaip DApp. Programa siunčia operacijas iš atitinkamų paskyrų, tikrina kvitų būsenas ir perkelia kito bloko laiką iki termino, kai reikia patikrinti vėlavimą. Po kiekvieno ciklo tikrinama pradinė būsena, sutarties likutis, įmoka ir abiejų gavėjų kreditai.

Komanda perrašo [27 operacijų duomenis](gas.csv) ir [diagramą](gas-chart.svg). Toliau pateiktos lentelės aprašo užfiksuotą bandymą. Laikinas tinklas išjungiamas, todėl jo operacijų identifikatoriai galioja tik to bandymo kontekste. Demonstracinė sutartis ir piniginė lieka nepakeistos.

## Kaip skaičiuojamas mokestis

CSV faile `block` žymi bloką, `hash` – operacijos identifikatorių, `status` – rezultatą (1 pavyko, 0 atmesta). `limit` yra siuntėjo nustatyta riba, `gas` – kvito `gasUsed`, `price` – `effectiveGasPrice` (wei už vienetą), `fee` – mokestis wei. Kiekvienos operacijos mokestį skaičiuojame atskirai, tada sumuojame.

Pirmo pirkimo riba buvo 500 000 vienetų. Operacija sunaudojo 114 168. Pirkėjas sumokėjo 114 168 × 1 888 610 492 = 215 618 882 650 656 wei, arba 0,000215618882650656 ETH. Prekės 1 ETH įmoka apskaitoma atskirai. Atšaukus užsakymą pirkėjas gali atsiimti įmoką, o operacijų mokesčiai negrąžinami.

## Penki scenarijai

![Žalia dalis rodo sąnaudas iki lėšų atsiėmimo imtinai, geltona – pakartotinį skelbimą](gas-chart.svg)

| Scenarijus | Iki išmokos | Skelbimas | Iš viso „gas“ | Visų dalyvių mokestis (wei) |
|---|---:|---:|---:|---:|
| Pirkėjas patvirtina | 266 757 | 34 512 | 301 269 | 516 624 968 262 163 |
| Pirkėjas atšaukia | 197 933 | 34 714 | 232 647 | 315 646 855 562 928 |
| Pardavėjas vėluoja | 197 811 | 34 714 | 232 525 | 281 260 749 170 724 |
| Kurjeris vėluoja | 234 378 | 34 714 | 269 092 | 300 535 851 635 962 |
| Pirkėjas nepatvirtina | 264 690 | 34 512 | 299 202 | 316 305 988 479 371 |

Vienkartinis diegimas ir atskiras atmestas bandymas į ciklus neįtraukti. Kiekvienas scenarijus matuotas vieną kartą. Kaina už dujų vienetą tarp blokų kito. Pirmas ir paskutinis pirkimai sunaudojo po 114 168 vienetus, bet paskutinio pirkimo mokestis buvo 122 271 833 017 200 wei. Sutarties veiksmus todėl lyginame pagal „gas“ kiekį. Vietiniai mokesčiai neprognozuoja realios ETH kainos viešajame tinkle.

## Kur sunaudojama daugiausia dujų

| Funkcija | Kas siunčia šiame bandyme | „Gas“ | Ką atlieka |
|---|---|---:|---|
| `constructor` | Pardavėjas | 1 633 259 | Įdiegia kodą ir nustato prekės duomenis |
| `order()` | Pirkėjas | 114 168 | Įrašo pirkėją, įmoką, terminą ir būseną |
| `confirm(address)` | Pardavėjas | 36 315 | Paskiria kurjerį ir keičia terminą |
| `markDelivered()` | Kurjeris | 32 799 | Pradeda gavimo patvirtinimo laikotarpį |
| `accept()` | Pirkėjas | 53 083 | Priskiria įmoką pardavėjui |
| `claimPayment()` | Pardavėjas | 51 016 | Po gavimo termino pats inicijuoja išmoką |
| `cancel()` | Pirkėjas | 53 373 | Atšaukia prieš pardavėjo patvirtinimą |
| `expire()` | Pirkėjas | 53 251 / 53 503 | Grąžina kreditą vėluojant pardavėjui / kurjeriui |
| `withdraw()` | Lėšų gavėjas | 30 392 | Nunulina kreditą ir perveda ETH |
| `relist()` | Pardavėjas | 34 512 / 34 714 | Vėl paskelbia po pardavimo / grąžinimo |

Pirkimas sudaro apie 43 % įprasto pardavimo iki išmokos. Jo metu keli anksčiau tušti sutarties saugyklos laukai gauna reikšmes. Kurjeriui vėluojant ciklas sunaudoja 36 567 vienetais daugiau nei vėluojant pardavėjui. Iš jų 36 315 tenka kurjerio paskyrimui, likę 252 – skirtingai vykdomai termino patikrai.

**Atmesta operacija.** Stebėtojas be kredito iškvietė `withdraw()`. Sutartis atmetė išmoką, bet iki atmetimo atliktos patikros sunaudojo 23 551 vienetą. „MetaMask“ užklausos atmetimas prieš išsiunčiant operaciją tokio mokesčio nesukuria.

**Pakartotinis skelbimas.** Po sėkmingo pardavimo paruošti kitą tokios pačios prekės pardavimą kainavo 34 512 vietoje 1 633 259 dujų vienetų. Sutaupyta 1 598 747 vienetai (97,9 % šio paruošimo veiksmo). Tai naudinga nuosekliems pardavimams. Viena sutartis vienu metu valdo vieną užsakymą.
