# Blokų grandinių technologijų 4-oji užduotis

Prekės pirkimo ir pristatymo išmanioji sutartis parašyta „Solidity“. Diegimą ir automatinius testus vietiniame Ethereum tinkle valdo JavaScript programa, paleidziama su Node.js.

## Versijos

| Versija | Apimtis | Būsena |
| --- | --- | --- |
| v0.1 | Verslo modelis, sekų diagrama, sutartis, vietinis diegimas ir C++ testai | Įgyvendinta ir patikrinta vietiniame tinkle |
| v0.2 | DApp su „MetaMask“, išplėsti C++ testai ir paleidimo instrukcijos | Įgyvendinta |
| v0.3 | DI peržiūra, išmokos įvykių tvarka ir piniginės konteksto patikra | Įgyvendinta |
| Dabartine versija | Diegimas, integraciniai testai ir DApp serveris perkelti i „JavaScript“ | Igyvendinta |

## Etapai

- **v0.1.** Aprašytas pirkimo ir pristatymo modelis, sukurta „Solidity“ sutartis ir C++ programa jai diegti bei testuoti vietiniame „Anvil“ tinkle.
- **v0.2.** Pridėta DApp sąsaja su „MetaMask“ ir C++ komanda jai paleisti. Užsakymo veiksmus tapo galima atlikti naršyklėje. Išplėsti C++ testai.
- **v0.3.** Po DI peržiūros sutvarkyta išmokos įvykių tvarka ir pridėta „MetaMask“ paskyros bei tinklo patikra prieš siunčiant operaciją. Pridėti išmokos testai ir palyginti rezultatai su v0.2.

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

## Sekų diagrama

![Prekės pirkimo, pristatymo ir atšaukimo sekų diagrama](docs/sequence.svg)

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

Reikia Node.js 22 arba naujesnes versijos, [Foundry](https://getfoundry.sh/introduction/installation/) ir MetaMask narsykles pletinio.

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

Jei vietines HTTP jungtys ribojamos, paleiskite Anvil su papildoma parinktimi `--ipc`. Pries vykdydami diegimo ir testavimo komandas nustatykite `$env:DELIVERY_RPC_URL = '\\.\pipe\anvil.ipc'`. DApp ir MetaMask vietiniam tinklui vis tiek naudoja HTTP.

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

## Sąsajos ekranvaizdžiai

Ekranvaizdžiuose rodoma projekto DApp sąsaja su demonstraciniais adresais ir imituotais sutarties duomenimis.

**Paskelbta.** Prekė kainuoja 1 ETH, o užsakymas dar nepateiktas. Sąsajoje rodomas mygtukas **Pirkti**.

![Paskelbta prekė ir pirkimo mygtukas](docs/screenshots/paskelbta.png)

**Pristatyta.** Kurjeris pažymėjo pristatymą, sutartyje laikoma 1 ETH įmoka ir pirkėjas gali patvirtinti gavimą.

![Pristatytas užsakymas ir gavimo patvirtinimo mygtukas](docs/screenshots/pristatyta.png)

## Testai

`node src/delivery.mjs test` vykdo du „JavaScript“ integracinius scenarijus ir kiekvienam diegia naują sutartį. Tikrinami operacijų kvitai, sutarties būsena, laikoma įmoka, gavėjų kreditai ir sutarties balansas.

| Grupė | Ką tikrina |
| --- | --- |
| Pirkimas ir pristatymas | Pradinė būsena, tiksli įmoka, kurjerio paskyrimas, pristatymas, gavimo patvirtinimas ir išmoka pardavėjui. |
| Atšaukimas ir grąžinimas | Pirkėjas atšaukia nepatvirtintą užsakymą ir atsiima visą įmoką. |
| Dalyvių teisės | Pardavėjas negali pirkti savo prekės ar atšaukti pirkėjo užsakymo. Svetimas adresas negali pažymėti pristatymo, patvirtinti gavimo ar atsiimti lėšų. |
| Įvestis ir veiksmų tvarka | Atmetama netiksli įmoka, bandymas paskirti pirkėją kurjeriu, per ankstyvas gavimo patvirtinimas, atšaukimas po patvirtinimo ir pakartotinė išmoka. |

**Rankinė patikra su „MetaMask“.** Naršyklėje prijungėme piniginę, perjungėme ją iš tinklo ID `1` į vietinį tinklą `1337` ir įkėlėme sutartį. Puslapyje buvo rodoma prekė „Backpack“, kaina 1 ETH ir būsena **Paskelbta**. Importavome „Anvil“ pirkėjo paskyrą #1. Pirkimo bandymą piniginė atmetė, kol importuotai paskyrai nesuteikėme prieigos prie puslapio per **Connect**. Prijungus paskyrą, pirkimo operacija pavyko.

**Automatinė patikra.** Išplėsti v0.2 C++ testai praėjo tikrame „Anvil“ tinkle per IPC. DApp integracijos patikra su imituota pinigine apėmė pristatymą, išmoką, atšaukimą ir grąžinimą, taip pat paskyros ir tinklo pakeitimą bei operacijos atmetimą.

## Įrankiai

| Įrankis | Paskirtis |
| --- | --- |
| Node.js 22+ | JavaScript diegimo komanda, integraciniai testai ir vietinis DApp serveris. |
| „Solidity“ 0.8.28 | Ethereum išmanioji sutartis. |
| „Foundry“ 1.10.1 | `anvil` paleidžia vietinį tinklą, `forge` kompiliuoja ir diegia sutartį, `cast` siunčia operacijas bei skaito duomenis. |
| HTML, CSS ir naršyklės „JavaScript“ | DApp puslapis ir ryšys su „MetaMask“. |

## DI naudojimas

### v0.3 peržiūra

Peržiūrai naudotas „OpenAI Codex“ (GPT-6). Peržiūrint taikyti v0.3 reikalavimai ir išnagrinėti `contracts/Delivery.sol`, `web/app.js` bei esami C++ testai. Palyginimo pagrindas yra išsaugotas v0.2 Git įrašas `4617af4`.

| Peržiūros klausimas | Pasiūlymas ir sprendimas |
| --- | --- |
| Kokia įvykių tvarka, jei lėšų gavėjas yra sutartis ir pervedimo metu registruoja savo įvykį? | Perkelti `Withdrawn` registravimą prieš išorinį pervedimą. Pritaikyta, nes kitaip gavėjo įvykis matomas anksčiau už išmokos įvykį. Nepavykus pervedimui, visa operacija atšaukiama, todėl išmokos įvykis nepatenka į kvitą, o kreditas išlieka. |
| Kas nutinka, jei „MetaMask“ paskyra ar tinklas pasikeičia tarp duomenų parodymo ir mygtuko paspaudimo? | Prieš siunčiant operaciją dar kartą nuskaityti paskyrą ir tinklą, o pasikeitus kontekstui atnaujinti duomenis ir sustabdyti siuntimą. Pritaikyta. Klaidai `4100` pridėta instrukcija prijungti paskyrą per **Connect**. |
| Ar išmokai reikalingas papildomas pakartotinio įėjimo užraktas? | Apsvarstyta ir atmesta. Gavėjo kreditas nunulinamas prieš išorinį kvietimą, todėl pakartotinis kvietimas iš tos pačios paskyros neturi ką išmokėti. Esamas pakartotinės išmokos testas praėjo abiejose versijose. |

### v0.2 ir v0.3 palyginimas

Abiem versijoms naudoti tie patys C++ scenarijai, „Solidity“ 0.8.28, „Foundry“ 1.10.1 ir švieži „Anvil“ tinklai su ID `1337`, keturiomis paskyromis bei 1 ETH prekės kaina. C++ testuose ryšiui naudotas IPC. Abu nauji `WithdrawalTest` testai paleisti ir su v0.2 sutartimi, laikinai įkeliant tą patį testų failą į v0.2 kopiją. DApp patikrinta abiejose versijose su tuo pačiu imituotu „MetaMask“ paskyros pasikeitimu be `accountsChanged` pranešimo.

| Patikra | v0.2 | v0.3 |
| --- | --- | --- |
| C++ pirkimo, pristatymo, atšaukimo, lėšų ir teisių scenarijai | Abu praėjo. | Abu praėjo. |
| `Withdrawn` ir gavėjo įvykių tvarka | Testas nepraėjo. Gavėjo įvykis buvo pirmas. | Testas praėjo. `Withdrawn` buvo pirmas. |
| Gavėjas atmeta išmoką, paskui ją priima | Testas praėjo. Kreditas išliko ir išmoka pavyko pakartojus. | Tas pats rezultatas. |
| Paskyra pakeičiama prieš pirkimą | Vienas `eth_sendTransaction` bandymas su sena paskyra. Imituota piniginė jį atmetė. | Nė vieno siuntimo bandymo su sena paskyra. Sąsaja parodė naują paskyrą, o pakartotas pirkimas pavyko. |

Išmokos įvykių tvarka tapo nuspėjama, o DApp pateikia aiškesnę žinutę ir apsaugo nuo siuntimo su pasenusiu kontekstu. Kiekvienam DApp veiksmui dabar reikia dviejų papildomų piniginės užklausų, vykdomų lygiagrečiai. Esami pagrindiniai scenarijai praėjo abiejose versijose. v0.3 naršyklėje su tikru „MetaMask“ plėtiniu dar nepatikrinta.

Išmokos regresijos testus galima pakartoti projekto aplanke.

```powershell
forge test --offline --match-contract WithdrawalTest
```

Rengiant v0.2 „Codex“ padėjo įgyvendinti DApp, išplėsti C++ testus ir atnaujinti paleidimo instrukcijas. Operacijų patvirtinimas naršyklėje pagrįstas [„MetaMask“ JSON-RPC dokumentacija](https://docs.metamask.com/metamask-connect/evm/reference/json-rpc-api/eth_sendTransaction/).

Kuriant v0.1 naudotas codex. Padėjo suprasti, kad atlikti užduoti parengti pradinį kodą, atlikti testus bei dokumentaciją.

## Šaltiniai, kodo kilmė ir indėlis

- Verslo modelio prielaidos ir etapų reikalavimai paimti iš kurso 4-osios praktinės užduoties aprašo.
- Vietinio tinklo paleidimas, sutarties diegimas ir testavimas remiasi [„Foundry“ dokumentacija](https://getfoundry.sh/reference/).
- DApp piniginės užklausos remiasi [„MetaMask“ dokumentacija](https://docs.metamask.com/metamask-connect/evm/reference/json-rpc-api/eth_sendTransaction/). Lėšų atsiėmimo tvarka atitinka [„Solidity“ saugumo rekomendaciją](https://docs.soliditylang.org/en/v0.8.28/security-considerations.html#use-the-checks-effects-interactions-pattern).
- Teste `Withdrawal.t.sol` deklaruota tik reikalinga „Foundry“ testavimo sąsajos `Vm` dalis. Įvykių struktūra atitinka [oficialią `Vm.Log` apibrėžtį](https://foundry-rs.github.io/foundry/foundry_evm_core/abi/Vm/struct.Log.html). Sutarties, C++ programos ir DApp kodas parengtas šiam projektui su „Codex“ pagalba.
- Mano indėlis – pasirinkau C++ projekto įgyvendinimui, paruošiau vietinę „Foundry“ aplinką, paleidau v0.1 diegimą ir testus, v0.2 prijungiau „MetaMask“ prie „Anvil“ ir rankiniu būdu patikrinau pirkimą.
