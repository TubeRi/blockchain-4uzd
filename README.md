# Blokų grandinių technologijų 4-oji užduotis

Prekės pirkimo ir pristatymo išmanioji sutartis parašyta „Solidity“. Diegimą ir automatinius testus vietiniame Ethereum tinkle valdo C++17 programa.

## Versijos

| Versija | Apimtis | Būsena |
| --- | --- | --- |
| v0.1 | Verslo modelis, sekų diagrama, sutartis, vietinis diegimas ir C++ testai | Įgyvendinta ir patikrinta vietiniame tinkle |
| v0.2 | DApp su „MetaMask“ ir paleidimo instrukcijos | Planuojama |
| v0.3 | DI peržiūra ir palyginimas su v0.2 | Planuojama |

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

Reikia `g++` ir [„Foundry“](https://getfoundry.sh/introduction/installation/).

**1. Paleiskite vietinį tinklą ir palikite terminalą atidarytą.**

```powershell
& "$env:USERPROFILE\.foundry\bin\anvil.exe" --host 127.0.0.1 --port 8545 --chain-id 1337 --accounts 4
```

**2. Kitame „PowerShell“ terminale, projekto aplanke, vykdykite:**

```powershell
$env:Path = "$env:USERPROFILE\.foundry\bin;$env:Path"
g++ -std=c++17 src/delivery.cpp tests/delivery.cpp -o delivery.exe
.\delivery.exe deploy
.\delivery.exe test
```

## Testai

`.\delivery.exe test` vykdo du C++ scenarijus. Kiekvienam diegiama nauja sutartis. Tikrinami operacijų kvitai, sutarties būsena, laikoma įmoka, gavėjų kreditai ir sutarties balansas.

| Grupė | Ką tikrina |
| --- | --- |
| Pirkimas ir pristatymas | Pradinė būsena, tiksli įmoka, kurjerio paskyrimas, pristatymas, gavimo patvirtinimas ir išmoka pardavėjui. |
| Atšaukimas ir grąžinimas | Pirkėjas atšaukia nepatvirtintą užsakymą ir atsiima visą įmoką. |
| Dalyvių teisės | Pardavėjas negali pirkti savo prekės ar atšaukti pirkėjo užsakymo. Svetimas adresas negali pažymėti pristatymo, patvirtinti gavimo ar atsiimti lėšų. |
| Įvestis ir veiksmų tvarka | Atmetama netiksli įmoka, bandymas paskirti pirkėją kurjeriu, per ankstyvas gavimo patvirtinimas, atšaukimas po patvirtinimo ir pakartotinė išmoka. |

Vietinė patikra „Windows“ sistemoje su „Foundry“ 1.10.1 ir „Anvil“ tinklu (ID 1337) pavyko. Diegimo komanda išvedė sutarties adresą, o testų komanda išvedė `Passed purchase, delivery, cancellation, refund and access checks`.

## Įrankiai

| Įrankis | Paskirtis |
| --- | --- |
| C++17 ir `g++` | C++ programos ir testų kūrimas bei kompiliavimas. |
| „Solidity“ 0.8.28 | Ethereum išmanioji sutartis. |
| „Foundry“ 1.10.1 | `anvil` paleidžia vietinį tinklą, `forge` kompiliuoja ir diegia sutartį, `cast` siunčia operacijas bei skaito duomenis. |

## DI naudojimas

Kuriant v0.1 naudotas codex. Padėjo suprasti, kad atlikti užduoti parengti pradinį kodą, atlikti testus bei dokumentaciją.
