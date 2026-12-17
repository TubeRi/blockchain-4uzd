# Blokų grandinių technologijų 4-oji užduotis

Prekės pirkimo ir pristatymo išmanioji sutartis parašyta „Solidity“. Diegimas, integraciniai testai ir vietinis DApp serveris paleidžiami su „Node.js“.

## Versijos

| Versija | Apimtis | Būsena |
| --- | --- | --- |
| v0.1 | Verslo modelis, sekų diagrama, sutartis, vietinis diegimas ir integraciniai testai | Įgyvendinta ir patikrinta vietiniame tinkle |
| v0.2 | DApp su „MetaMask“, išplėsti integraciniai testai ir paleidimo instrukcijos | Įgyvendinta |
| v0.3 | DI peržiūra, išmokos įvykių tvarka ir piniginės konteksto patikra | Įgyvendinta |

Istorinės versijos pagal „Git“ įrašus – [v0.1](https://github.com/TubeRi/blockchain-4uzd/commit/6642afe), [v0.2](https://github.com/TubeRi/blockchain-4uzd/commit/4617af4) ir [v0.3](https://github.com/TubeRi/blockchain-4uzd/commit/cc88c55). Toliau pateiktos komandos skirtos dabartinei „JavaScript“ versijai.

## Etapai

- **v0.1.** Aprašytas pirkimo ir pristatymo procesas, sukurta sekų diagrama ir „Solidity“ sutartis. Vietiniame „Anvil“ tinkle patikrintas diegimas ir pagrindiniai scenarijai integraciniais testais.
- **v0.2.** Pridėta naršyklės DApp su „MetaMask“. Pirkėjas, pardavėjas ir kurjeris galėjo atlikti savo veiksmus per sąsają. Išplėsti integraciniai testai ir papildytos paleidimo instrukcijos.
- **v0.3.** Po DI peržiūros sutvarkyta išmokos įvykių tvarka ir pridėti regresijos testai. DApp prieš siųsdama operaciją iš naujo patikrina aktyvią „MetaMask“ paskyrą ir tinklą.

## Papildomos užduotys

- **„MetaMask“ prijungimas ir atjungimas.** DApp rodo prisijungimo būseną ir aktyvios paskyros adresą. Mygtukas **Atsijungti nuo „MetaMask“** atšaukia svetainės leidimą pasiekti piniginės paskyras.
- **Sutarties įkėlimo patikros.** Klaidingas arba nulinis sutarties adresas pažymimas įvesties lauke. Bandant įkelti sutartį be „MetaMask“, rodomas pranešimas. Tikrinamas iš sutarties gautų dalyvių adresų formatas.
- **Rankinis bandymas vietiniame tinkle.** Su trimis „MetaMask“ paskyromis atliktas visas scenarijus „Anvil“ tinkle (ID `1337`). Pirkėjas sumokėjo 1 testinį ETH, pardavėjas patvirtino užsakymą ir paskyrė kurjerį, kurjeris pažymėjo pristatymą, pirkėjas patvirtino gavimą, o pardavėjas atsiėmė įmoką. Galutinė būsena buvo **Užbaigta**, o pardavėjo atsiimama suma tapo **0 ETH**.
- **Užstrigusios operacijos diagnostika.** Palyginus „Anvil“ laukiamą operacijos numerį su „MetaMask“ išsiųstos operacijos numeriu (`nonce`), aptiktas eilės tarpas. Išvalius vietinio tinklo operacijų istoriją „MetaMask“ ir pateikus pirkimą iš naujo, operacija buvo patvirtinta.

- **Automatinis sutarties įkėlimas.** Diegimo komanda paruošia DApp nustatymus. Perjungus paskyrą atnaujinamas vaidmuo ir galimi veiksmai. Pardavėjui automatiškai pasiūlomas vietinio kurjerio adresas.
- **Sąsaja skirtingiems ekranams.** Kompiuteryje užsakymo eiga rodoma horizontaliai, telefone – vertikaliai. Aktyvus dalyvis pažymimas žodžiu „Jūs“, o jo veiksmas rodomas virš adresų sąrašo.

## Problema

Iš anksto sumokėjęs pirkėjas rizikuoja negauti prekės. Iš anksto išsiuntęs prekę pardavėjas rizikuoja negauti mokėjimo. Sutartis laiko pirkėjo įmoką iki gavimo patvirtinimo. Kol pardavėjas nepatvirtino užsakymo, pirkėjas gali jį atšaukti ir atsiimti įmoką.

## Dalyviai ir teisės

| Dalyvis | Teisės |
| --- | --- |
| Pardavėjas | Diegdamas skelbia prekę ir kainą. Patvirtina užsakymą, paskiria kurjerį ir atsiima atlaisvintą įmoką. |
| Pirkėjas | Užsako prekę sumokėdamas tikslią kainą. Iki pardavėjo patvirtinimo gali atšaukti užsakymą ir atsiimti įmoką. Po pristatymo patvirtina gavimą. |
| Kurjeris | Pardavėjo paskirtas adresas pažymi prekę pristatyta. Jis turi skirtis nuo pardavėjo ir pirkėjo adresų. |
| Kiti adresai | Gali skaityti viešus duomenis. Kol prekė laisva, pirmas tinkamai sumokėjęs adresas, išskyrus pardavėją, tampa pirkėju. |

## Užsakymo būsenos

| Būsena | Reikšmė |
| --- | --- |
| `Listed` | Prekė paskelbta ir laukia užsakymo. |
| `Ordered` | Pirkėjas sumokėjo, o įmoka laikoma sutartyje. |
| `Confirmed` | Pardavėjas patvirtino užsakymą ir paskyrė kurjerį. |
| `Delivered` | Kurjeris pažymėjo pristatymą. Pirkėjas turi 60 sekundžių patvirtinti gavimą, vėliau išmoką gali inicijuoti pardavėjas. |
| `Completed` | Pardavėjas gali atsiimti įmoką ir vėl paskelbti prekę. |
| `Cancelled` | Pirkėjui atsiėmus įmoką, pardavėjas gali vėl paskelbti prekę. |

## Pagrindiniai veiksmai

| Veiksmas | Sutarties funkcija | Dalyvis | Būsenos pokytis |
| --- | --- | --- | --- |
| Paskelbti prekę ir kainą | `constructor(product_, price_)` | Pardavėjas | Pradinė būsena `Listed` |
| Užsakyti ir sumokėti tikslią kainą | `order()` | Pirkėjas | `Listed` → `Ordered` |
| Patvirtinti užsakymą ir paskirti kurjerį | `confirm(courier_)` | Pardavėjas | `Ordered` → `Confirmed` |
| Pažymėti pristatymą | `markDelivered()` | Kurjeris | `Confirmed` → `Delivered` |
| Patvirtinti gavimą | `accept()` | Pirkėjas | `Delivered` → `Completed` |
| Priskirti išmoką pardavėjui | `claimPayment()` | Pardavėjas suėjus gavimo terminui | `Delivered` → `Completed` |
| Atšaukti užsakymą | `cancel()` | Pirkėjas | `Ordered` → `Cancelled` |
| Paskelbti iš naujo | `relist()` | Pardavėjas po išmokos | `Cancelled` arba `Completed` → `Listed` |
| Priskirti grąžinimą pirkėjui | `expire()` | Bet kas pasibaigus terminui | `Ordered` arba `Confirmed` → `Cancelled` |
| Atsiimti priskirtas lėšas | `withdraw()` | Lėšų gavėjas | Būsena nesikeičia |

## Proceso taisyklės

- Diegiant sutartį reikia pateikti netuščią prekės pavadinimą ir didesnę už nulį kainą.
- Užsakymo įmoka turi tiksliai atitikti kainą wei vienetais. Pardavėjas negali užsisakyti savo prekės.
- Kurjerio adresas turi skirtis nuo nulinio, pardavėjo ir pirkėjo adresų.
- Sutartis tikrina operacijos siuntėją, užsakymo būseną ir įvestį. Pažeidus taisyklę, operacija atmetama ir sutarties duomenys nepasikeičia.

### Lėšų apskaita

Kaina ir įmoka apskaitomos sveikaisiais wei. Sutartis tikrina būseną, veiksmą atliekančio adreso teises ir įvestį. Užbaigus užsakymą įmoka priskiriama pardavėjui, o atšaukus ji priskiriama pirkėjui. Tik atitinkamas adresas gali atsiimti jam priskirtą sumą. Išmokėjimo teisė panaudojama vieną kartą. Nepavykus pervesti sumos, operacija atšaukiama ir teisė atsiimti lėšas išlieka.

### Vieši duomenys ir įvykiai

Viešai prieinami prekės pavadinimas, kaina, dalyvių adresai, būsena, užlaikyta įmoka ir gavėjams priskirtos sumos. Sutartis registruoja `Listed`, `Ordered`, `Confirmed`, `Delivered`, `Completed`, `Cancelled` ir `Withdrawn` įvykius.

## Terminai ir pakartotinis pardavimas

- Nuo pirkimo pardavėjas turi **60 sekundžių** patvirtinti užsakymą. Iki patvirtinimo pirkėjas gali pats atšaukti užsakymą.
- Nuo patvirtinimo kurjeris turi **120 sekundžių** pažymėti pristatymą. Tada prasideda pirkėjo patvirtinimo terminas.
- Pasibaigus užsakymo patvirtinimo arba pristatymo terminui sutartis atmeta pavėluotą veiksmą. Bet kas gali spausti **Priskirti grąžinimą pirkėjui**. Sutartis pati operacijos nesiunčia. Tik pirkėjas gali atsiimti grąžinamą įmoką.
- Kurjeriui pažymėjus pristatymą, pirkėjas turi **60 sekundžių** paspausti **Patvirtinti gavimą** ir patvirtinti operaciją. Jei nespėja, tik pardavėjas gali spausti **Priskirti išmoką pardavėjui**. Abiem atvejais įmoka tampa prieinama pardavėjui.
- Po sėkmingo pardavimo lėšas atsiima pardavėjas. Abiem atvejais gavėjui paspaudus **Atsiimti lėšas** ir patvirtinus išmoką pardavėjas gali spausti **Paskelbti iš naujo**. Sutartis išvalo pirkėjo bei kurjerio adresus ir išlaiko prekę, kainą bei įvykių istoriją.

Laikmatis skaičiuoja likusį laiką pagal tinklo būsimo bloko laiką ir nuo užklausos praėjusias sekundes. Jei būsimo bloko duomenų nėra, naudojamas paskutinis blokas. Atnaujinus duomenis laikmatis sinchronizuojamas iš naujo. Sutartis tikrina operacijos bloko laiką. Demonstracinius intervalus keiskite Delivery.sol konstantose prieš diegimą.

### Terminų testai atskirame tinkle

Atskirame terminale paleiskite **anvil --port 18557**. Naujame „PowerShell“ terminale vykdykite šias komandas ir po testų jį uždarykite. Tik šiame prievade testai perkelia bandomojo tinklo laiką.

    $env:DELIVERY_RPC_URL = "http://127.0.0.1:18557"
    node src/delivery.mjs test

Tikrinama, kad likus sekundei grąžinimas negalimas, suėjus terminui atmetamas pavėluotas veiksmas, įmoka grąžinama tik kartą ir prekę galima paskelbti iš naujo.

## Modelio ribos

Vienu metu galimas vienas užsakymas. Sutartis negali patikrinti fizinio pristatymo. Po 60 sekundžių pardavėjas gali remtis vien kurjerio patvirtinimu, todėl modelis priklauso nuo kurjerio sąžiningumo. Ginčų sprendimas nenumatytas.

## Sekų diagrama

![Pirkimas, pristatymas, atšaukimas ir išmokėjimas](docs/sequence.svg)

## Paleidimas

Reikia „Node.js“ 22 arba naujesnės versijos, [„Foundry“](https://getfoundry.sh/introduction/installation/) ir „MetaMask“ naršyklės plėtinio.

**1. Projekto aplanke paleiskite vietinį tinklą ir palikite terminalą atidarytą.**

```powershell
$env:Path = "$env:USERPROFILE\.foundry\bin;$env:Path"
node src/delivery.mjs network
```

„Anvil“ kas 5 sekundes ir išjungiant su **Ctrl+C** įrašo būseną į `.anvil/state.json`. Kitą kartą ta pati komanda atkuria sutartis, likučius ir patvirtintų operacijų numerius. Šis failas saugomas tik vietiniame kompiuteryje. Prieš uždarydami terminalą palaukite, kol procesas baigs darbą.

**Pereinant nuo ankstesnio paleidimo būdo.** Jei dar veikia senas „Anvil“ be automatinio saugojimo, kitame terminale vieną kartą paleiskite `node src/delivery.mjs save` po paskutinės patvirtintos operacijos. Ši komanda pakeičia vietinę kopiją dabartine tinklo būsena. Sustabdykite seną procesą su **Ctrl+C** ir paleiskite `network`. Išsaugoma patvirtinta būsena. „MetaMask“ laukiančių operacijų istoriją valdo pati piniginė.

**2. Kitame „PowerShell“ terminale atidarykite projekto aplanką.**

Pirmą kartą, atnaujinę sutarties kodą arba norėdami sukurti atskirą sutartį paleiskite šias komandas.

```powershell
$env:Path = "$env:USERPROFILE\.foundry\bin;$env:Path"
node src/delivery.mjs deploy
```

Jeigu tęsiate išsaugotą užsakymą, praleiskite diegimą. Abiem atvejais paleiskite DApp serverį.

```powershell
node src/delivery.mjs serve
```

**3. Atidarykite [DApp](http://127.0.0.1:8080) ir prisijunkite su „MetaMask“.**

Pasirinkite **Vietinis Anvil** ir patvirtinkite tinklo perjungimą, jei piniginė jo paprašys. Vietinio tinklo RPC yra `http://127.0.0.1:8545`, ID `1337`, valiuta ETH. Užsakymas atsidaro automatiškai.

Komanda `deploy` įrašo adresą, grandinės ID, ABI (sutarties funkcijų aprašą), funkcijų selektorius ir viešą kurjerio adresą į `web/contract.json`. Puslapis perskaito šį failą ir pagal ABI susieja funkcijų pavadinimus su „Forge“ sugeneruotais selektoriais. Užsakymo duomenys skaitomi iš grandinės. Komanda `test` naudoja atskirus sutarties egzempliorius ir išsaugo demonstracijos nustatymus.

**Demonstracija.** Prijunkite tris „Anvil“ paskyras prie tos pačios svetainės. Pirkėjas (#1) paspaudžia **Pirkti**. Pirmą užklausą atmeskite piniginėje ir parodykite, kad būsena tebėra **Paskelbta**. Pakartokite pirkimą ir patvirtinkite. Pardavėjas (#0) patikrina pasiūlytą kurjerį (#2) ir patvirtina užsakymą. Kurjeris pažymi pristatymą, pirkėjas patvirtina gavimą, pardavėjas atsiima 1 testinį ETH. Po kiekvieno žingsnio sulaukite patvirtinimo ir perjunkite paskyrą „MetaMask“. Jei reikia, suteikite jai prieigą per **Connect**.

**Atskira nauja sutartis.** Palikite „Anvil“ ir serverį veikti. Kitame terminale paleiskite `node src/delivery.mjs deploy` ir atnaujinkite pagrindinį DApp puslapį. Per **Sutarties nustatymus** galima atverti kitą sutartį ir grįžti prie naujausios. Rankiniu būdu pasirinkta sutartis įsimenama puslapio nuorodoje.

**Jeigu operacija laukia.** Patikrinkite operacijos ID „MetaMask“ ir paspauskite **Atnaujinti duomenis**. Jei operacija laukia dėl numerių tarpo, DApp rodo, kokio numerio laukia „Anvil“ ir koks numeris suteiktas operacijai. Patikrinkite, ar yra ankstesnių nepatvirtintų operacijų. Jei piniginės operacijos numeris didesnis už `cast nonce <paskyros_adresas> --rpc-url http://127.0.0.1:8545` rezultatą, patikrinkite laukiančias operacijas. Mūsų bandyme vietinio tinklo numerių neatitikimą išsprendė „MetaMask“ **Settings → Developer tools → Delete activity and nonce data**. Ši komanda ištrina pasirinkto tinklo vietinę operacijų istoriją. Prieš ją naudodami patikrinkite, ar pasirinktas **Vietinis Anvil**.

### Testinės paskyros prijungimas

1. Terminale, kuriame paleistas `anvil.exe`, išvesties pradžioje raskite skiltį **Private Keys**. Paskyra #0 yra pardavėjas, #1 – pirkėjas, #2 – kurjeris.
2. „MetaMask“ paskyrų meniu pasirinkite **Import account**. Lauke **Private key** įklijuokite atitinkamą demonstracinį raktą iš tos skilties. Komandos `deploy` eilutėje `Buyer` rodomas viešas adresas, kurį galima naudoti paskyrai atpažinti.
3. Pasirinkę importuotą paskyrą, jei prie svetainės rodoma **Not connected**, „MetaMask“ spauskite **Connect**. DApp laukelyje **Paskyra** patikrinkite, ar rodomas pasirinktas adresas. „Anvil“ paskyros jau turi testinių ETH.

## DApp veikimas

Puslapis iš sutarties skaito prekės pavadinimą, kainą, užsakymo būseną, dalyvių adresus, laikomą įmoką ir aktyvios paskyros atsiimamą sumą. Keičiant paskyrą ar tinklą perskaitomi duomenys ir atnaujinami galimi veiksmai. Veiksmą patvirtinkite „MetaMask“ lange. Gavus operacijos kvitą, puslapis parodo rezultatą ir atnaujina sutarties duomenis.

| Paskyra ir veiksmas sąsajoje | Sutarties funkcija |
| --- | --- |
| Pirkėjas perka už nurodytą kainą | `order()` |
| Pardavėjas įveda kurjerio adresą ir patvirtina | `confirm(courier_)` |
| Kurjeris pažymi pristatymą | `markDelivered()` |
| Pirkėjas patvirtina gavimą | `accept()` |
| Pirkėjas atšaukia dar nepatvirtintą užsakymą | `cancel()` |
| Pardavėjas atsiima išmoką arba pirkėjas atsiima grąžintą įmoką | `withdraw()` |

Atšaukimo scenarijui pradėkite naują užsakymą. Po pirkimo, prieš pardavėjo patvirtinimą, pirkėjas pasirenka **Atšaukti užsakymą** ir **Atsiimti lėšas**.

### DApp sąsaja

- **Prisijungimas.** Matoma aktyvi paskyra, piniginės būsena ir tinklas. Sutartis įkeliama automatiškai. Mygtukas viršuje leidžia prisijungti arba atsijungti.
- **Užsakymo kortelė.** Rodomas prekės pavadinimas, eigos juosta, kaina, sutartyje laikoma įmoka ir aktyvios paskyros atsiimama suma. Dalyvių skiltyje matyti pardavėjo, pirkėjo bei kurjerio adresai ir aktyvios paskyros vaidmuo.
- **Kitas veiksmas.** Sąsaja rodo veiksmus pagal vaidmenį ir užsakymo būseną. Pardavėjui tvirtinant užsakymą atsiranda atskiras kurjerio adreso laukas. Operacija patvirtinama „MetaMask“, o po jos DApp parodo rezultatą ir atnaujina užsakymo duomenis.

### Mokėjimo eiga ir ekrano nuotraukos

Ekrano nuotraukose rodoma dabartinė DApp su vietinio „Anvil“ bandymo duomenimis. Naršyklėje atkurti sutarties atsakymai ir imituotas piniginės ryšys.

| Veiksmas | Ką parodo DApp | Kas vyksta su įmoka |
| --- | --- | --- |
| Įkeliama sutartis | **Paskelbta**, yra mygtukas **Pirkti** | Kaina 1 ETH, įmoka 0 ETH. |
| Pirkėjas paspaudžia **Pirkti** ir patvirtina mokėjimą | **Užsakyta** | Sutartyje laikomas 1 ETH. |
| Pardavėjas įveda kurjerio adresą ir patvirtina užsakymą | **Patvirtinta**, įrašytas kurjerio adresas | Sutartyje toliau laikomas 1 ETH. |
| Kurjeris paspaudžia **Pažymėti pristatyta** | **Pristatyta**, pirkėjas gali patvirtinti gavimą | Sutartyje toliau laikomas 1 ETH. |
| Pirkėjas paspaudžia **Patvirtinti gavimą** | **Užbaigta** | Laikoma įmoka tampa 0 ETH, pardavėjui priskiriamas atsiimamas 1 ETH. |
| Pardavėjas paspaudžia **Atsiimti lėšas** | Rodoma **Operacija patvirtinta** | Pardavėjui pervedamas 1 ETH, jo atsiimama suma tampa 0 ETH. |

**Prieš mokėjimą.** Įkelta prekė ir rodoma pirkėjui skirta parinktis **Pirkti**.

![Paskelbta prekė, 1 ETH kaina ir pirkimo mygtukas](docs/screenshots/paskelbta.png)

**Po pristatymo.** Įmoka tebelaikoma sutartyje, kol pirkėjas patvirtins gavimą.

![Pristatytas užsakymas ir gavimo patvirtinimo mygtukas](docs/screenshots/pristatyta.png)

**Pardavėjas ir kurjeris.** Pirmoje nuotraukoje matomas užpildytas kurjerio laukas. Antroje – kurjerio veiksmas siaurame ekrane.

![Pardavėjo patvirtinimo forma](docs/screenshots/uzsakyta.png)

<img src="docs/screenshots/mobile.png" width="300" alt="Kurjerio veiksmas 390 pikselių pločio ekrane">

**Išmokėjimas.** Pirkėjui patvirtinus gavimą, pardavėjas gali atsiimti 1 ETH. Po pervedimo atsiimama suma lygi nuliui.

![Pardavėjo atsiimama suma](docs/screenshots/ismoka.png)
![Užbaigtas užsakymas po išmokėjimo](docs/screenshots/baigta.png)

### Operacijų sąnaudos

Iš naujo paleistame „Anvil“ tinkle, įdiegus sutartį ir atlikus demonstracijos veiksmus, iš operacijų kvitų gauti šie rezultatai. Mokestis wei vienetais yra `gasUsed × effectiveGasPrice`. Jis priklauso nuo bloko ir dujų kainos.

| Veiksmas | Panaudota dujų (gas) | Mokestis (wei) |
| --- | ---: | ---: |
| Pirkimas | 91 848 | 173 097 577 443 432 |
| Kurjerio paskyrimas | 31 073 | 55 145 565 414 723 |
| Pristatymas | 27 601 | 46 316 462 511 900 |
| Gavimo patvirtinimas | 52 824 | 84 173 399 853 000 |
| Išmokėjimas | 30 370 | 46 148 627 539 070 |

Pirkimas sunaudojo daugiausia dujų, nes sutartis įrašo pirkėjo adresą, įmoką ir naują būseną. Pakartoję veiksmą, kvitą peržiūrėkite su `cast receipt <operacijos_ID> --rpc-url http://127.0.0.1:8545`.

## Testai

`node src/delivery.mjs test` paleidžia visą „JavaScript“ testų rinkinį veikiančiame „Anvil“ tinkle. Tikrinami pirkimas, pristatymas, atšaukimas, grąžinimas, dalyvių teisės, išmokos įvykių tvarka ir išmokos pakartojimas po gavėjo atmetimo. Pagalbinė sutartis `tests/WithdrawalRecipient.sol` imituoja išmoką laikinai atmetantį gavėją.

| Grupė | Ką tikrina |
| --- | --- |
| Pirkimas ir pristatymas | Pradinė būsena, tiksli įmoka, kurjerio paskyrimas, pristatymas, gavimo patvirtinimas ir išmoka pardavėjui. |
| Atšaukimas ir grąžinimas | Pirkėjas atšaukia nepatvirtintą užsakymą ir atsiima visą įmoką. |
| Dalyvių teisės | Pardavėjas negali pirkti savo prekės ar atšaukti pirkėjo užsakymo. Svetimas adresas negali pažymėti pristatymo, patvirtinti gavimo ar atsiimti lėšų. |
| Įvestis ir veiksmų tvarka | Atmetama netiksli įmoka, bandymas paskirti pirkėją kurjeriu, per ankstyvas gavimo patvirtinimas, atšaukimas po patvirtinimo ir pakartotinė išmoka. |

**Rankinė patikra su „MetaMask“.** Naršyklėje prijungėme piniginę, perjungėme ją iš tinklo ID `1` į vietinį tinklą `1337` ir įkėlėme sutartį. Puslapyje buvo rodoma prekė „Backpack“, kaina 1 ETH ir būsena **Paskelbta**. Importavome „Anvil“ pirkėjo paskyrą #1. Pirkimo bandymą piniginė atmetė, kol importuotai paskyrai nesuteikėme prieigos prie puslapio per **Connect**. Prijungus paskyrą, pirkimo operacija pavyko.

**Automatinė patikra.** Išplėsti v0.2 integraciniai testai praėjo tikrame „Anvil“ tinkle per IPC. DApp integracijos patikra su imituota pinigine apėmė pristatymą, išmoką, atšaukimą ir grąžinimą, taip pat paskyros ir tinklo pakeitimą bei operacijos atmetimą.

## Įrankiai

| Įrankis | Paskirtis |
| --- | --- |
| „Node.js“ 22+ | „JavaScript“ diegimo komanda, integraciniai testai ir vietinis DApp serveris. |
| „Solidity“ 0.8.28 | Ethereum išmanioji sutartis. |
| „Foundry“ 1.10.1 | `anvil` paleidžia vietinį tinklą, `forge` kompiliuoja ir diegia sutartį, `cast` siunčia operacijas bei skaito duomenis. |
| HTML, CSS ir naršyklės „JavaScript“ | DApp puslapis ir ryšys su „MetaMask“. |

## DI naudojimas

### v0.3 peržiūra

Peržiūrai naudotas „OpenAI Codex“ (GPT-6). Peržiūrint taikyti v0.3 reikalavimai ir išnagrinėti `contracts/Delivery.sol`, `web/app.js` bei esami integraciniai testai. Palyginimo pagrindas yra išsaugotas v0.2 Git įrašas `4617af4`.

| Peržiūros klausimas | Pasiūlymas ir sprendimas |
| --- | --- |
| Kokia įvykių tvarka, jei lėšų gavėjas yra sutartis ir pervedimo metu registruoja savo įvykį? | Perkelti `Withdrawn` registravimą prieš išorinį pervedimą. Pritaikyta, nes kitaip gavėjo įvykis matomas anksčiau už išmokos įvykį. Nepavykus pervedimui, visa operacija atšaukiama, todėl išmokos įvykis nepatenka į kvitą, o kreditas išlieka. |
| Kas nutinka, jei „MetaMask“ paskyra ar tinklas pasikeičia tarp duomenų parodymo ir mygtuko paspaudimo? | Prieš siunčiant operaciją dar kartą nuskaityti paskyrą ir tinklą, o pasikeitus kontekstui atnaujinti duomenis ir sustabdyti siuntimą. Pritaikyta. Klaidai `4100` pridėta instrukcija prijungti paskyrą per **Connect**. |
| Ar išmokai reikalingas papildomas pakartotinio įėjimo užraktas? | Apsvarstyta ir atmesta. Gavėjo kreditas nunulinamas prieš išorinį kvietimą, todėl pakartotinis kvietimas iš tos pačios paskyros neturi ką išmokėti. Esamas pakartotinės išmokos testas praėjo abiejose versijose. |

### v0.2 ir v0.3 palyginimas

Istoriniam v0.2 ir v0.3 palyginimui naudoti tie patys integraciniai scenarijai, „Solidity“ 0.8.28, „Foundry“ 1.10.1 ir švieži „Anvil“ tinklai su ID `1337`, keturiomis paskyromis bei 1 ETH prekės kaina. Išmokos regresijos scenarijai ir piniginės konteksto pasikeitimas tikrinti abiejose sutarties versijose.

| Patikra | v0.2 | v0.3 |
| --- | --- | --- |
| Pirkimo, pristatymo, atšaukimo, lėšų ir teisių scenarijai | Abu praėjo. | Abu praėjo. |
| `Withdrawn` ir gavėjo įvykių tvarka | Testas nepraėjo. Gavėjo įvykis buvo pirmas. | Testas praėjo. `Withdrawn` buvo pirmas. |
| Gavėjas atmeta išmoką, paskui ją priima | Testas praėjo. Kreditas išliko ir išmoka pavyko pakartojus. | Tas pats rezultatas. |
| Paskyra pakeičiama prieš pirkimą | Vienas `eth_sendTransaction` bandymas su sena paskyra. Imituota piniginė jį atmetė. | Nė vieno siuntimo bandymo su sena paskyra. Sąsaja parodė naują paskyrą, o pakartotas pirkimas pavyko. |

Išmokos įvykių tvarka tapo nuspėjama, o DApp pateikia aiškesnę žinutę ir apsaugo nuo siuntimo su pasenusiu kontekstu. Kiekvienam DApp veiksmui dabar reikia dviejų papildomų piniginės užklausų, vykdomų lygiagrečiai. Esami pagrindiniai scenarijai praėjo abiejose versijose. Vėlesnis rankinis bandymas su „MetaMask“ ir „Anvil“ aprašytas skyriuje „Papildomos užduotys“.

Išmokos regresijos testus galima pakartoti projekto aplanke.

```powershell
node src/delivery.mjs test
```

Rengiant v0.2 „Codex“ padėjo įgyvendinti DApp, išplėsti integracinius testus ir atnaujinti paleidimo instrukcijas. Operacijų patvirtinimas naršyklėje pagrįstas [„MetaMask“ JSON-RPC dokumentacija](https://docs.metamask.com/metamask-connect/evm/reference/json-rpc-api/eth_sendTransaction/).

Kuriant v0.1 naudotas codex. Padėjo suprasti, kaip atlikti užduotį, parengti pradinį kodą, atlikti testus bei dokumentaciją.

## Šaltiniai ir indėlis

Verslo taisyklės paremtos Vilniaus universiteto ketvirtosios praktinės užduoties aprašu. Vietinio tinklo ir diegimo įrankiai aprašyti [Foundry dokumentacijoje](https://getfoundry.sh/). Automatinio sutarties nustatymų perdavimo idėja perimta iš [dziugasvas projekto](https://github.com/dziugasvas/blockchain-tech-4) ir pritaikyta „Forge“ bei „Node.js“. Su „Codex“ pagalba parengtas kodas ir patikros. Vietinį scenarijų su trimis „MetaMask“ paskyromis atlikau rankiniu būdu.
