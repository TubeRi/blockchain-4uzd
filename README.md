# Blokų grandinių technologijų 4-oji užduotis

Prekės pirkimo ir pristatymo išmanioji sutartis parašyta „Solidity“. Diegimas, integraciniai testai ir vietinis DApp serveris paleidžiami su „Node.js“.

## Versijos

| Versija | Apimtis | Būsena |
| --- | --- | --- |
| v0.1 | Verslo modelis, sekų diagrama, sutartis, vietinis diegimas ir integraciniai testai | Įgyvendinta ir patikrinta vietiniame tinkle |
| v0.2 | DApp su „MetaMask“, išplėsti integraciniai testai ir paleidimo instrukcijos | Įgyvendinta |
| v0.3 | DI peržiūra, išmokos įvykių tvarka ir piniginės konteksto patikra | Įgyvendinta |

## Etapai

- **v0.1.** Aprašytas pirkimo ir pristatymo procesas, sukurta sekų diagrama ir „Solidity“ sutartis. Vietiniame „Anvil“ tinkle patikrintas diegimas ir pagrindiniai scenarijai integraciniais testais.
- **v0.2.** Pridėta naršyklės DApp su „MetaMask“. Pirkėjas, pardavėjas ir kurjeris galėjo atlikti savo veiksmus per sąsają. Išplėsti integraciniai testai ir papildytos paleidimo instrukcijos.
- **v0.3.** Po DI peržiūros sutvarkyta išmokos įvykių tvarka ir pridėti regresijos testai. DApp prieš siųsdama operaciją iš naujo patikrina aktyvią „MetaMask“ paskyrą ir tinklą.

## Papildomos užduotys

- **„MetaMask“ prijungimas ir atjungimas.** DApp rodo prisijungimo būseną ir aktyvios paskyros adresą. Mygtukas **Atsijungti nuo „MetaMask“** atšaukia svetainės leidimą pasiekti piniginės paskyras.
- **Sutarties įkėlimo patikros.** Klaidingas arba nulinis sutarties adresas pažymimas įvesties lauke. Bandant įkelti sutartį be „MetaMask“, rodomas pranešimas. Tikrinamas iš sutarties gautų dalyvių adresų formatas.
- **Rankinis bandymas vietiniame tinkle.** Su trimis „MetaMask“ paskyromis atliktas visas scenarijus „Anvil“ tinkle (ID `1337`). Pirkėjas sumokėjo 1 testinį ETH, pardavėjas patvirtino užsakymą ir paskyrė kurjerį, kurjeris pažymėjo pristatymą, pirkėjas patvirtino gavimą, o pardavėjas atsiėmė įmoką. Galutinė būsena buvo **Užbaigta**, o pardavėjo atsiimama suma tapo **0 ETH**.
- **Užstrigusios operacijos diagnostika.** Palyginus „Anvil“ laukiamą operacijos numerį su „MetaMask“ išsiųstos operacijos numeriu (`nonce`), aptiktas eilės tarpas. Išvalius vietinio tinklo operacijų istoriją „MetaMask“ ir pateikus pirkimą iš naujo, operacija buvo patvirtinta.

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
| `Delivered` | Kurjeris pažymėjo pristatymą. Sutartis laukia pirkėjo patvirtinimo. |
| `Completed` | Galutinė būsena. Pirkėjas patvirtino gavimą ir įmoką gali atsiimti pardavėjas. |
| `Cancelled` | Galutinė būsena. Pirkėjas atšaukė užsakymą ir gali atsiimti įmoką. |

## Pagrindiniai veiksmai

| Veiksmas | Sutarties funkcija | Dalyvis | Būsenos pokytis |
| --- | --- | --- | --- |
| Paskelbti prekę ir kainą | `constructor(product_, price_)` | Pardavėjas | Pradinė būsena `Listed` |
| Užsakyti ir sumokėti tikslią kainą | `order()` | Pirkėjas | `Listed` → `Ordered` |
| Patvirtinti užsakymą ir paskirti kurjerį | `confirm(courier_)` | Pardavėjas | `Ordered` → `Confirmed` |
| Pažymėti pristatymą | `markDelivered()` | Kurjeris | `Confirmed` → `Delivered` |
| Patvirtinti gavimą | `accept()` | Pirkėjas | `Delivered` → `Completed` |
| Atšaukti užsakymą | `cancel()` | Pirkėjas | `Ordered` → `Cancelled` |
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

## Modelio ribos

Vienas sutarties egzempliorius skirtas vienai prekei ir vienam užsakymui.

Sutartis remiasi kurjerio ir pirkėjo patvirtinimais. Jei pardavėjas nepatvirtina užsakymo, pirkėjas gali jį atšaukti. Po patvirtinimo, kurjeriui arba pirkėjui neatlikus savo veiksmo, įmoka lieka sutartyje. Šiame etape terminų ir ginčų sprendimo nėra.

## Paleidimas

Reikia „Node.js“ 22 arba naujesnės versijos, [„Foundry“](https://getfoundry.sh/introduction/installation/) ir „MetaMask“ naršyklės plėtinio.

**1. Paleiskite vietinį tinklą ir palikite terminalą atidarytą.**

```powershell
& "$env:USERPROFILE\.foundry\bin\anvil.exe" --host 127.0.0.1 --port 8545 --chain-id 1337 --accounts 4
```

**2. Kitame „PowerShell“ terminale, projekto aplanke, įdiekite sutartį ir paleiskite DApp.**

```powershell
$env:Path = "$env:USERPROFILE\.foundry\bin;$env:Path"
node src/delivery.mjs deploy
node src/delivery.mjs test
node src/delivery.mjs serve
```

**3. Atidarykite [DApp](http://127.0.0.1:8080) ir prisijunkite su „MetaMask“.**

Pasirinkite **Perjungti į vietinį tinklą** ir patvirtinkite perjungimą piniginėje. Jei tinklą pridedate ranka, naudokite RPC `http://127.0.0.1:8545`, grandinės ID `1337` ir valiutą ETH. Įklijuokite diegimo komandos išvestą `Contract` adresą ir spauskite **Įkelti sutartį**.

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

Norėdami išbandyti atšaukimą po sėkmingo pristatymo, įdiekite naują sutartį ir įkelkite naują adresą. Norėdami patikrinti „MetaMask“ atmetimą, pasirinkite **Pirkti** ir atmeskite operaciją piniginėje. Sąsaja turi parodyti pranešimą, o būsena turi likti **Paskelbta**. Pakeitę paskyrą patikrinkite, ar mygtukai atitinka jos teises.

### DApp sąsaja

- **Prisijungimas.** Rodoma piniginės būsena, aktyvios paskyros adresas ir tinklas. Viršuje esantis mygtukas prijungia „MetaMask“ arba atšaukia svetainės prieigą prie piniginės. Sutartis įkeliama pasirinkus tinklą ir įvedus diegimo metu gautą adresą.
- **Užsakymo kortelė.** Rodomas prekės pavadinimas, eigos juosta, kaina, sutartyje laikoma įmoka ir aktyvios paskyros atsiimama suma. Dalyvių skiltyje matyti pardavėjo, pirkėjo bei kurjerio adresai ir aktyvios paskyros vaidmuo.
- **Kitas veiksmas.** Sąsaja rodo veiksmus pagal vaidmenį ir užsakymo būseną. Pardavėjui tvirtinant užsakymą atsiranda atskiras kurjerio adreso laukas. Operacija patvirtinama „MetaMask“, o po jos DApp parodo rezultatą ir atnaujina užsakymo duomenis.

### Mokėjimo eiga ir ekrano nuotraukos

Nuotraukose parodytos demonstracinės DApp būsenos. Lentelėje aprašytas visas 1 testinio ETH scenarijus, rankiniu būdu išbandytas vietiniame „Anvil“ tinkle su „MetaMask“.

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
