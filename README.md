# Blokų grandinių technologijų 4-oji užduotis

Prekės pirkimo ir pristatymo išmanioji sutartis parašyta „Solidity“. Diegimas, integraciniai testai ir vietinis DApp serveris paleidžiami su „Node.js“.

[Paleidimas](#paleidimas) · [Sekų diagrama](#sekų-diagrama) · [DApp veikimas](#dapp-veikimas) · [Testai](#testai) · [Sąnaudų analizė](docs/gas-analysis.md)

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

### Tolimesni darbai po v0.3

1. **Perėjimas prie „JavaScript“.** Diegimas, vietinis serveris ir integraciniai testai perkelti į „Node.js“. Sutartis liko parašyta „Solidity“.
2. **Paleidimas ir sąsaja.** Pridėtas automatinis sutarties įkėlimas, paskyrų keitimas, vietinio tinklo būsenos saugojimas ir prisitaikantis išdėstymas.
3. **Verslo modelio plėtra.** Įgyvendinti trys terminai, grąžinimas vėluojant pardavėjui ar kurjeriui, pardavėjo teisė į išmoką vėluojant pirkėjui ir pakartotinis skelbimas.
4. **Matavimai.** Iš 27 operacijų kvitų palyginti penki scenarijai, diegimas, pakartotinis skelbimas ir atmesta išmoka.

Toliau aprašyta dabartinė vietinė versija. Sąsajoje galima pasirinkti „Sepolia“, tačiau viešojo tinklo diegimas ir bandymas šiame darbe nepateikiami.

## Papildomos užduotys

- **„MetaMask“ prijungimas ir atjungimas.** DApp rodo prisijungimo būseną ir aktyvios paskyros adresą. Mygtukas **Atsijungti nuo „MetaMask“** atšaukia svetainės leidimą pasiekti piniginės paskyras.
- **Sutarties įkėlimo patikros.** Klaidingas arba nulinis sutarties adresas pažymimas įvesties lauke. Bandant įkelti sutartį be „MetaMask“, rodomas pranešimas. Tikrinamas iš sutarties gautų dalyvių adresų formatas.
- **Rankinis bandymas vietiniame tinkle.** Su trimis „MetaMask“ paskyromis atliktas visas scenarijus „Anvil“ tinkle (ID `1337`). Pirkėjas sumokėjo 1 testinį ETH, pardavėjas patvirtino užsakymą ir paskyrė kurjerį, kurjeris pažymėjo pristatymą, pirkėjas patvirtino gavimą, o pardavėjas atsiėmė įmoką. Galutinė būsena buvo **Užbaigta**, o pardavėjo atsiimama suma tapo **0 ETH**.
- **Užstrigusios operacijos diagnostika.** Palyginus „Anvil“ laukiamą operacijos numerį su „MetaMask“ išsiųstos operacijos numeriu (`nonce`), aptiktas eilės tarpas. Išvalius vietinio tinklo operacijų istoriją „MetaMask“ ir pateikus pirkimą iš naujo, operacija buvo patvirtinta.

- **Automatinis sutarties įkėlimas.** Diegimo komanda paruošia DApp nustatymus. Perjungus paskyrą atnaujinamas vaidmuo ir galimi veiksmai. Pardavėjui automatiškai pasiūlomas vietinio kurjerio adresas.
- **Sąsaja skirtingiems ekranams.** Kompiuteryje užsakymo eiga rodoma horizontaliai, telefone – vertikaliai. Aktyvus dalyvis pažymimas žodžiu „Jūs“, o jo veiksmas rodomas virš adresų sąrašo.
- **Modelio išplėtimas.** Užsakymą galima pakartoti toje pačioje sutartyje. [Terminai ir pakartotinis pardavimas](#terminai-ir-pakartotinis-pardavimas) aprašo, kas gali atsiimti įmoką kiekvienu atveju.
- **Transakcijų analizė.** [Matavimų ataskaitoje](docs/gas-analysis.md) pateikti kvitų duomenys, mokesčio skaičiavimo pavyzdys ir sutarties pakartotinio naudojimo nauda.

## Problema

Iš anksto sumokėjęs pirkėjas rizikuoja negauti prekės. Iš anksto išsiuntęs prekę pardavėjas rizikuoja negauti mokėjimo. Sutartis laiko pirkėjo įmoką iki jos priskyrimo pardavėjui arba grąžinimo pirkėjui. Kol pardavėjas nepatvirtino užsakymo, pirkėjas gali jį atšaukti ir atsiimti įmoką.

## Dalyviai ir teisės

| Dalyvis | Teisės |
| --- | --- |
| Pardavėjas | Nustato prekę ir kainą, patvirtina užsakymą, paskiria kurjerį. Pirkėjui laiku nepatvirtinus gavimo, gali inicijuoti išmoką. Atsiima uždarbį ir po atsiskaitymo gali vėl paskelbti prekę. |
| Pirkėjas | Užsako prekę sumokėdamas tikslią kainą. Iki pardavėjo patvirtinimo gali atšaukti užsakymą ir atsiimti įmoką. Po pristatymo patvirtina gavimą. |
| Kurjeris | Pardavėjo paskirtas adresas pažymi prekę pristatyta. Jis turi skirtis nuo pardavėjo ir pirkėjo adresų. |
| Kiti adresai | Gali skaityti viešus duomenis ir iškviesti `expire()` praleidus patvirtinimo arba pristatymo terminą. Grąžinimas visada priklauso pirkėjui. Kol prekė laisva, pirmas tinkamai sumokėjęs adresas, išskyrus pardavėją, tampa pirkėju. |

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

Viešai prieinami prekės pavadinimas, kaina, dalyvių adresai, būsena, aktyvus terminas (`deadline`, sekundės nuo „Unix“ epochos, 0 kai termino nėra), užlaikyta įmoka ir gavėjams priskirtos sumos. Sutartis registruoja `Listed`, `Ordered`, `Confirmed`, `Delivered`, `Completed`, `Cancelled` ir `Withdrawn` įvykius.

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

Tikrinama sekundė prieš terminą ir pati termino riba. Kai `block.timestamp >= deadline`, pavėluotas veiksmas atmetamas. Pirmais dviem atvejais tikrinamas pirkėjo grąžinimas, trečiu – pardavėjo išmoka, apsauga nuo dvigubo atsiėmimo ir pakartotinis skelbimas. Baigę uždarykite testų terminalą, kad kitos komandos vėl naudotų įprastą prievadą 8545.

## Modelio ribos

Vienu metu galimas vienas užsakymas. Sutartis negali patikrinti fizinio pristatymo. Po 60 sekundžių pardavėjas gali remtis vien kurjerio patvirtinimu, todėl modelis priklauso nuo kurjerio sąžiningumo. Ginčų sprendimas nenumatytas.

## Sekų diagrama

Laikui pasibaigus būsena savaime nepasikeičia. Rodyklės žymi operacijas, kurias dalyviai siunčia per „MetaMask“. Grąžinimo pavyzdžiuose operaciją inicijuoja pirkėjas, nors `expire()` gali iškviesti bet kas.

~~~mermaid
sequenceDiagram
    participant P as Pirkėjas
    participant S as Sutartis
    participant V as Pardavėjas
    participant K as Kurjeris
    V->>S: constructor – prekė ir kaina
    P->>S: order() – 1 ETH
    alt Pirkėjas atšaukia arba pardavėjas vėluoja
        P->>S: cancel() iki patvirtinimo arba expire() po 60 s
        P->>S: withdraw() – grąžinimas
    else Pardavėjas patvirtina per 60 s
        V->>S: confirm(kurjeris)
        alt Kurjeris vėluoja
            P->>S: expire() po 120 s
            P->>S: withdraw() – grąžinimas
        else Kurjeris pristato per 120 s
            K->>S: markDelivered()
            alt Pirkėjas patvirtina per 60 s
                P->>S: accept()
            else Gavimo terminas baigėsi
                V->>S: claimPayment()
            end
            V->>S: withdraw() – išmoka
        end
    end
    V->>S: relist() – galima pirkti iš naujo
~~~

[Ankstesnio bazinio modelio diagrama](docs/sequence.svg)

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

**Demonstracija.** Prijunkite tris „Anvil“ paskyras prie tos pačios svetainės. Pirkėjas (#1) paspaudžia **Pirkti**. Pirmą užklausą atmeskite piniginėje ir parodykite, kad būsena tebėra **Paskelbta**. Pakartokite pirkimą ir patvirtinkite. Pardavėjas (#0) patikrina pasiūlytą kurjerį (#2) ir patvirtina užsakymą. Kurjeris pažymi pristatymą, pirkėjas patvirtina gavimą, pardavėjas atsiima 1 testinį ETH. Po kiekvieno žingsnio sulaukite patvirtinimo ir perjunkite paskyrą „MetaMask“. Jei reikia, suteikite jai prieigą per **Connect**. Pardavėjui atsiėmus lėšas, paspauskite **Paskelbti iš naujo** ir parodykite, kad tas pats sutarties adresas vėl rodo būseną **Paskelbta**.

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
| Bet kuris dalyvis paspaudžia **Priskirti grąžinimą pirkėjui** | `expire()` |
| Pardavėjas paspaudžia **Priskirti išmoką pardavėjui** | `claimPayment()` |
| Pardavėjas paspaudžia **Paskelbti iš naujo** | `relist()` |

Atšaukimo scenarijui pradėkite naują užsakymą. Po pirkimo, prieš pardavėjo patvirtinimą, pirkėjas pasirenka **Atšaukti užsakymą** ir **Atsiimti lėšas**.

### DApp sąsaja

- **Prisijungimas.** Matoma aktyvi paskyra, piniginės būsena ir tinklas. Sutartis įkeliama automatiškai. Mygtukas viršuje leidžia prisijungti arba atsijungti.
- **Užsakymo kortelė.** Rodomas prekės pavadinimas, eigos juosta, kaina, sutartyje laikoma įmoka ir aktyvios paskyros atsiimama suma. Dalyvių skiltyje matyti pardavėjo, pirkėjo bei kurjerio adresai ir aktyvios paskyros vaidmuo.
- **Kitas veiksmas.** Sąsaja rodo veiksmus pagal vaidmenį ir užsakymo būseną. Pardavėjui tvirtinant užsakymą atsiranda atskiras kurjerio adreso laukas. Operacija patvirtinama „MetaMask“, o po jos DApp parodo rezultatą ir atnaujina užsakymo duomenis.

### Mokėjimo eiga ir ekrano nuotraukos

Nuotraukose parodytas pagrindinis pirkimo scenarijus ankstesnėje sąsajoje. Naršyklėje atkurti sutarties atsakymai ir imituotas piniginės ryšys. Naujesnėje versijoje papildomai rodomas laikmatis, veiksmai pasibaigus terminui ir pakartotinio skelbimo mygtukas.

| Veiksmas | Ką parodo DApp | Kas vyksta su įmoka |
| --- | --- | --- |
| Įkeliama sutartis | **Paskelbta**, yra mygtukas **Pirkti** | Kaina 1 ETH, įmoka 0 ETH. |
| Pirkėjas paspaudžia **Pirkti** ir patvirtina mokėjimą | **Užsakyta** | Sutartyje laikomas 1 ETH. |
| Pardavėjas įveda kurjerio adresą ir patvirtina užsakymą | **Patvirtinta**, įrašytas kurjerio adresas | Sutartyje toliau laikomas 1 ETH. |
| Kurjeris paspaudžia **Pažymėti pristatyta** | **Pristatyta**, pirkėjas gali patvirtinti gavimą | Sutartyje toliau laikomas 1 ETH. |
| Pirkėjas paspaudžia **Patvirtinti gavimą** | **Užbaigta** | Laikoma įmoka tampa 0 ETH, pardavėjui priskiriamas atsiimamas 1 ETH. |
| Pardavėjas paspaudžia **Atsiimti lėšas** | Rodoma **Operacija patvirtinta** | Pardavėjui pervedamas 1 ETH, jo atsiimama suma tampa 0 ETH. |
| Pardavėjas paspaudžia **Paskelbti iš naujo** | **Paskelbta**, išvalyti pirkėjas ir kurjeris | Įmoka 0 ETH, kaina išlieka 1 ETH. |

**Prieš mokėjimą.** Įkelta prekė ir rodoma pirkėjui skirta parinktis **Pirkti**.

![Paskelbta prekė, 1 ETH kaina ir pirkimo mygtukas](docs/screenshots/paskelbta.png)

**Pardavėjas ir kurjeris.** Pirmoje nuotraukoje matomas užpildytas kurjerio laukas. Antroje – kurjerio veiksmas siaurame ekrane.

![Pardavėjo patvirtinimo forma](docs/screenshots/uzsakyta.png)

<img src="docs/screenshots/mobile.png" width="300" alt="Kurjerio veiksmas 390 pikselių pločio ekrane">

**Po pristatymo.** Pirkėjas turi 60 sekundžių patvirtinti gavimą. Terminui pasibaigus išmoką gali inicijuoti pardavėjas.

![Pristatytas užsakymas ir gavimo patvirtinimo mygtukas](docs/screenshots/pristatyta.png)

**Išmokėjimas.** Pirkėjui patvirtinus gavimą, pardavėjas gali atsiimti 1 ETH. Po pervedimo atsiimama suma lygi nuliui.

![Pardavėjo atsiimama suma](docs/screenshots/ismoka.png)
![Užbaigtas užsakymas po išmokėjimo](docs/screenshots/baigta.png)

## DApp transakcijų ir „gas“ sąnaudų analizė

Komanda `node src/delivery.mjs gas` atskirame laikiname „Anvil“ tinkle išmatuoja penkis užsakymo scenarijus, sutarties diegimą ir atmestą išmoką. Ji atnaujina CSV failą ir diagramą.

Įprastas pirkimas iki pardavėjo išmokos sunaudojo **266 757** dujų vienetus. Pakartotinis prekės skelbimas kainavo dar **34 512**, o naujos sutarties diegimas – **1 633 259**.

| Scenarijus | Iki lėšų atsiėmimo imtinai | Pakartotinis skelbimas | Visas ciklas („gas“) |
| --- | ---: | ---: | ---: |
| Pirkėjas patvirtina | 266 757 | 34 512 | 301 269 |
| Pirkėjas atšaukia | 197 933 | 34 714 | 232 647 |
| Pardavėjas vėluoja | 197 811 | 34 714 | 232 525 |
| Kurjeris vėluoja | 234 378 | 34 714 | 269 092 |
| Pirkėjas nepatvirtina | 264 690 | 34 512 | 299 202 |

Iš 27 operacijų 25 sudaro šiuos penkis ciklus. Diegimas ir atmesta stebėtojo išmoka (23 551 dujų vienetas) matuoti atskirai. Po pardavimo paruošti prekę kitam pirkimui su `relist()` prireikė **97,9 % mažiau dujų** nei diegiant naują sutartį. Šis sutaupymas taikomas tik pasiruošimui kitam pardavimui.

Terminale `purchase` apima veiksmus nuo pirkimo iki išmokos ar grąžinimo, `relist` – pakartotinį skelbimą, `total` – jų sumą. `fee` yra visų ciklo operacijų mokesčių suma wei be prekės kainos. Kiekvieno kvito mokestis skaičiuojamas `gasUsed × effectiveGasPrice`. Raidė `n` žymi „JavaScript“ tipą `BigInt`. Lyginant efektyvumą naudojamas dujų kiekis, nes kaina už vienetą tarp blokų kinta.

![Penkių užsakymo ciklų sąnaudos](docs/gas-chart.svg)

[Matavimai ir išvados](docs/gas-analysis.md) · [Operacijų duomenys](docs/gas.csv) · [JavaScript kodas](tests/gas.mjs)

## Testai

`node src/delivery.mjs test` įprastame 8545 prievade tikrina pagrindinius scenarijus ir išmokas. [Visam rinkiniui su terminų testais](#terminų-testai-atskirame-tinkle) naudokite atskirą tinklą adresu `http://127.0.0.1:18557`. Testai diegia savo sutartis ir nekeičia `web/contract.json`.

| Grupė | Ką tikrina |
| --- | --- |
| Pirkimas ir pristatymas | Pradinė būsena, tiksli įmoka, kurjerio paskyrimas, pristatymas, gavimo patvirtinimas ir išmoka pardavėjui. |
| Atšaukimas ir grąžinimas | Pirkėjas atšaukia nepatvirtintą užsakymą ir atsiima visą įmoką. |
| Dalyvių teisės | Pardavėjas negali pirkti savo prekės ar atšaukti pirkėjo užsakymo. Svetimas adresas negali pažymėti pristatymo, patvirtinti gavimo ar atsiimti lėšų. |
| Įvestis ir veiksmų tvarka | Atmetama netiksli įmoka, bandymas paskirti pirkėją kurjeriu, per ankstyvas gavimo patvirtinimas, atšaukimas po patvirtinimo ir pakartotinė išmoka. |
| Terminai | Atmetamas per ankstyvas išmokos ar grąžinimo prašymas ir pavėluotas patvirtinimas. |
| Pakartotinis skelbimas | Tik pardavėjas po išmokos gali atkurti pradinę būseną. Ankstesnis pirkėjas negali atšaukti kito pirkėjo užsakymo. |
| Išmokų patikimumas | Gavėjui atmetus pervedimą kreditas išlieka. Pakartotinė sėkminga išmoka negalima. |

**Dabartinės versijos rezultatai.** Atskirame „Anvil“ tinkle praėjo pirkimo, grąžinimo, teisių, pakartotinio skelbimo, visų trijų terminų ir išmokų regresijos testai. Atskirai patikrintos 27 operacijų sąnaudos. Šie testai tiesiogiai kreipiasi į sutartį. Visų trijų terminų rankinė patikra su „MetaMask“ dar nedokumentuota.

**Ankstesnė rankinė patikra su „MetaMask“.** Naršyklėje prijungėme piniginę, perjungėme ją iš tinklo ID `1` į vietinį tinklą `1337` ir įkėlėme sutartį. Puslapyje buvo rodoma prekė „Backpack“, kaina 1 ETH ir būsena **Paskelbta**. Importavome „Anvil“ pirkėjo paskyrą #1. Pirkimo bandymą piniginė atmetė, kol importuotai paskyrai nesuteikėme prieigos prie puslapio per **Connect**. Prijungus paskyrą, pirkimo operacija pavyko.

**Istorinė automatinė patikra.** Išplėsti v0.2 integraciniai testai praėjo tikrame „Anvil“ tinkle per IPC. DApp integracijos patikra su imituota pinigine apėmė pristatymą, išmoką, atšaukimą ir grąžinimą, taip pat paskyros ir tinklo pakeitimą bei operacijos atmetimą.

## Projekto failai

| Failas | Paskirtis |
| --- | --- |
| [Delivery.sol](contracts/Delivery.sol) | Dalyvių teisės, būsenos, terminai ir lėšų apskaita |
| [delivery.mjs](src/delivery.mjs) | Komandos `network`, `save`, `deploy`, `serve`, `test` ir `gas`, ryšys su „Anvil“ |
| [web.mjs](src/web.mjs) | Vietinis HTTP serveris |
| [index.html](web/index.html), [style.css](web/style.css), [app.js](web/app.js) | Sąsaja, „MetaMask“, laikmatis ir operacijų būsenos |
| [delivery.mjs testai](tests/delivery.mjs) | Pirkimo, atšaukimo, terminų ir pakartotinio pardavimo scenarijai |
| [withdrawal.mjs](tests/withdrawal.mjs), [WithdrawalRecipient.sol](tests/WithdrawalRecipient.sol) | Išmokos gavėjo elgsena ir įvykių tvarka |
| [gas.mjs](tests/gas.mjs) | Kvitų analizė, CSV ir SVG generavimas |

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

Po v0.3 „Codex“ padėjo perkelti įrankius į „JavaScript“, įgyvendinti terminus, išmokas, pakartotinį skelbimą, automatinį sutarties įkėlimą, tinklo būsenos saugojimą ir parengti dujų sąnaudų analizę.

## Šaltiniai ir indėlis

Verslo taisyklės paremtos Vilniaus universiteto ketvirtosios praktinės užduoties aprašu. Vietinio tinklo ir diegimo įrankiai aprašyti [Foundry dokumentacijoje](https://getfoundry.sh/). Automatinio sutarties nustatymų perdavimo idėja perimta iš [dziugasvas projekto](https://github.com/dziugasvas/blockchain-tech-4) ir pritaikyta „Forge“ bei „Node.js“. Su „Codex“ pagalba parengtas kodas ir patikros. Vietinį scenarijų su trimis „MetaMask“ paskyromis atlikau rankiniu būdu.
