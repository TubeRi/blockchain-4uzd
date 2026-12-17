// Selectors from the ABI of contracts/Delivery.sol.
const selector = {
  claimPayment: "c7dea2f2", expire: "79599f96", deadline: "29dcb0cf",
  product: "bf9ce952", price: "a035b1fe", seller: "08551a53", buyer: "7150d8ae",
  courier: "50a7f7d3", state: "c19d93fb", escrow: "e2fdcc17", credit: "d5d44d80",
  order: "bf15071d", confirm: "eb4dd8f2", markDelivered: "597825d0",
  relist: "6cb3dc90", accept: "2852b71c", cancel: "ea8a1af0", withdraw: "3ccfd60b"
};
const errors = {
  "82b42900": "Ši paskyra neturi teisės atlikti veiksmo.",
  "de4168ba": "Veiksmas negalimas dabartinėje užsakymo būsenoje.",
  "b4fa3fb3": "Netinkama įmoka arba kurjerio adresas.",
  "d0d04f60": "Šiai paskyrai nėra atsiimamų lėšų.",
  "90b8ec18": "Lėšų pervesti nepavyko."
};
const stateNames = ["Paskelbta", "Užsakyta", "Patvirtinta", "Pristatyta", "Užbaigta", "Atšaukta"];
const sepolia = "0xaa36a7";
const chain = {
  chainId: "0x539",
  chainName: "Vietinis Anvil",
  rpcUrls: ["http://127.0.0.1:8545"],
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
};
const networks = {
  [chain.chainId]: chain,
  [sepolia]: {
    chainId: sepolia, chainName: "Sepolia",
    rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
    nativeCurrency: chain.nativeCurrency,
    blockExplorerUrls: ["https://sepolia.etherscan.io"]
  }
};
const zero = "0x" + "0".repeat(40);
const injected = window.ethereum;
const wallet = (injected?.providers ?? [injected]).find(provider => provider?.isMetaMask);
const get = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
let target = params.get("network") === "sepolia" ? sepolia : chain.chainId;
let account = "";
let chainId = "";
let contract = "";
let deployment = null;
let order = null;
let revision = 0;
let readId = 0;
let walletChanges = 0;
let pending = false;
let walletRequestPending = false;

const request = (method, params = []) => wallet.request({ method, params });
const quantity = value => "0x" + value.toString(16);
const isAddress = address => /^0x[0-9a-f]{40}$/i.test(address);
const word = address => address.slice(2).padStart(64, "0");

function message(id, text, error = false) {
  const element = get(id);
  element.textContent = text;
  element.dataset.error = String(error);
}

function describe(error) {
  if (Number(error.code) === 4100) return "Paskyra neprijungta prie DApp. „MetaMask“ pasirinkite ją ir spauskite „Connect“.";
  if (Number(error.code) === 4001) return "Užklausa atmesta „MetaMask“ lange.";
  const data = error.data?.originalError?.data ?? error.data?.data ?? error.data;
  const selector = typeof data === "string" ? data.slice(2, 10).toLowerCase() : "";
  return errors[selector] ?? error.message ?? "Užklausos įvykdyti nepavyko.";
}

function decodeText(data) {
  const offset = Number(BigInt("0x" + data.slice(2, 66))) * 2 + 2;
  if (!Number.isSafeInteger(offset) || offset + 64 > data.length) throw new Error("Netinkamas sutarties atsakymas.");
  const size = Number(BigInt("0x" + data.slice(offset, offset + 64)));
  if (!Number.isSafeInteger(size) || offset + 64 + size * 2 > data.length) throw new Error("Netinkamas prekės pavadinimas.");
  const hex = data.slice(offset + 64, offset + 64 + size * 2);
  return new TextDecoder().decode(Uint8Array.from(hex.match(/../g) ?? [], byte => parseInt(byte, 16)));
}

function formatAmount(amount) {
  const unit = 10n ** 18n;
  const fraction = (amount % unit).toString().padStart(18, "0").replace(/0+$/, "");
  return (amount / unit).toString() + (fraction ? "," + fraction : "") + " ETH";
}

// Restored Anvil networks can run behind the computer clock. The pending
// block gives the time Anvil would use for a transaction sent now.
async function readNetworkTime() {
  const block = await request("eth_getBlockByNumber", ["pending", false])
    .catch(() => null);
  const timestamp = block?.timestamp ?? (await request("eth_getBlockByNumber", ["latest", false])).timestamp;
  return { timestamp: Number(BigInt(timestamp)), measuredAt: performance.now() };
}

function secondsLeft() {
  const elapsed = Math.floor((performance.now() - order.clock.measuredAt) / 1000);
  return Math.max(0, order.deadline - order.clock.timestamp - elapsed);
}

function showDeadline() {
  const timer = get("deadline");
  timer.hidden = !order.deadline;
  if (timer.hidden) return;
  const label = order.state === 1 ? "Užsakymo patvirtinimas" : order.state === 2 ? "Pristatymas" : "Gavimo patvirtinimas";
  const left = secondsLeft();
  timer.dataset.expired = String(!left);
  timer.textContent = left
    ? `${label} · liko ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`
    : label + " · terminas pasibaigė";
}

setInterval(() => {
  if (!order?.deadline) return;
  if (get("deadline").dataset.expired !== String(!secondsLeft())) render();
  else showDeadline();
}, 1000);

function availableActions() {
  if (!order || !account) return [];
  if (order.deadline && !secondsLeft()) {
    if (order.state === 3) {
      return account === order.seller ? [["claimPayment", "Priskirti išmoką pardavėjui"]] : [];
    }
    return [["expire", "Priskirti grąžinimą pirkėjui"]];
  }
  const actions = [];
  if (order.state === 0 && account !== order.seller) actions.push(["order", "Pirkti"]);
  if (order.state === 1 && account === order.seller) actions.push(["confirm", "Patvirtinti ir paskirti kurjerį"]);
  if (order.state === 1 && account === order.buyer) actions.push(["cancel", "Atšaukti užsakymą"]);
  if (order.state === 2 && account === order.courier) actions.push(["markDelivered", "Pažymėti pristatyta"]);
  if (order.state === 3 && account === order.buyer) actions.push(["accept", "Patvirtinti gavimą"]);
  if ((order.state === 5 || (order.state === 4 && order.supportsDeadlines)) &&
      account === order.seller && !order.payoutPending) {
    actions.push(["relist", "Paskelbti iš naujo"]);
  }
  if (order.credit > 0n) actions.push(["withdraw", "Atsiimti lėšas"]);
  return actions;
}

function render() {
  const connect = get("connect");
  connect.textContent = account ? "Atsijungti nuo „MetaMask“" : "Prisijungti su „MetaMask“";
  connect.disabled = walletRequestPending || pending;
  get("wallet-status").textContent = account ? "Prisijungta prie „MetaMask“" : "Neprisijungta";
  get("account").textContent = account || "Neprisijungta";
  get("network").textContent = networks[chainId]
    ? `${networks[chainId].chainName} (${Number(chainId)})`
    : chainId ? `Nepalaikomas tinklas (${Number(chainId)})` : "—";
  get("switch-network").hidden = !chainId || chainId === target;
  get("switch-network").textContent = `Perjungti į „${networks[target].chainName}“`;
  get("order").hidden = !order;
  get("contract-label").textContent = contract ? contract.slice(0, 6) + "…" + contract.slice(-4) : "";
  get("switch-network").disabled = walletRequestPending;
  get("wallet-status").dataset.connected = String(Boolean(account));
  get("latest").hidden = !deployment || (contract === deployment.address && target === deployment.chainId);
  get("connect").classList.toggle("secondary", Boolean(account));
  if (!order) return;

  showDeadline();
  const role = account === order.seller ? "Pardavėjas" : account === order.buyer ? "Pirkėjas"
    : account === order.courier ? "Kurjeris" : account && order.state === 0 ? "Galimas pirkėjas" : account ? "Stebėtojas" : "Neprisijungta";
  const values = {
    product: order.product, state: stateNames[order.state], role,
    price: formatAmount(order.price), escrow: formatAmount(order.escrow), credit: formatAmount(order.credit),
    seller: order.seller, buyer: order.buyer === zero ? "—" : order.buyer,
    courier: order.courier === zero ? "—" : order.courier
  };
  for (const [id, value] of Object.entries(values)) get(id).textContent = value;
  for (const name of ["seller", "buyer", "courier"]) {
    get(name).parentElement.dataset.active = String(account === order[name]);
  }
  const cancelled = order.state === 5;
  get("progress").hidden = cancelled;
  get("state").dataset.cancelled = String(cancelled);
  [...get("progress").children].forEach((step, index) => {
    step.dataset.step = index < (cancelled ? 2 : order.state) ? "done"
      : index === order.state ? "current" : "waiting";
    if (step.dataset.step === "current") step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });
  const explorer = get("contract-explorer");
  explorer.hidden = target !== sepolia;
  if (!explorer.hidden) explorer.href = `${networks[sepolia].blockExplorerUrls[0]}/address/${contract}`;
  const actions = availableActions();
  const waiting = [
    "Laukiama pirkėjo.", "Laukiama pardavėjo patvirtinimo.",
    "Laukiama, kol kurjeris pažymės pristatymą.", order.deadline && !secondsLeft()
      ? "Pardavėjas gali priskirti sau išmoką." : "Laukiama pirkėjo gavimo patvirtinimo.",
    order.payoutPending ? "Pardavėjas gali atsiimti įmoką." : "Pardavėjas gali vėl paskelbti prekę.",
    order.payoutPending ? "Laukiama, kol pirkėjas atsiims įmoką." : "Įmoka grąžinta. Pardavėjas gali vėl paskelbti prekę."
  ];
  const hints = {
    order: `Pirkimui reikės ${formatAmount(order.price)} ir tinklo mokesčio.`,
    confirm: "Įveskite kurjerio adresą ir patvirtinkite užsakymą.",
    cancel: "Pardavėjas dar nepatvirtino užsakymo. Iki tol galite jį atšaukti.",
    markDelivered: "Pažymėkite pristatymą, kad pirkėjas galėtų patvirtinti gavimą.",
    accept: "Patvirtinkite gavimą, kad pardavėjas galėtų atsiimti įmoką.",
    claimPayment: "Pirkėjo terminas pasibaigė. Patvirtinkite operaciją, tada atsiimkite lėšas.",
    expire: "Patvirtinus operaciją, tik pirkėjas galės atsiimti įmoką.",
    relist: "Prekė vėl bus parduodama už tą pačią kainą.",
    withdraw: `Galite atsiimti ${formatAmount(order.credit)}.`
  };
  get("next-step").textContent = !account ? "Norėdami atlikti veiksmą, prijunkite piniginę."
    : actions.length ? hints[actions[0][0]] : waiting[order.state];
  get("courier-field").hidden = !actions.some(([action]) => action === "confirm");
  const courier = get("courier-address");
  courier.disabled = pending;
  if (!get("courier-field").hidden && !courier.dataset.edited) {
    const suggested = target === chain.chainId && contract === deployment?.address
      ? deployment.demoCourier?.toLowerCase() : "";
    courier.value = isAddress(suggested) && ![order.seller, order.buyer, zero].includes(suggested) ? suggested : "";
    get("courier-help").textContent = courier.value
      ? "Parinkta „Anvil“ paskyra #2. Prieš tvirtindami patikrinkite adresą." : "";
  }
  get("actions").replaceChildren(...actions.map(([action, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (action === "cancel") button.className = "secondary danger";
    button.disabled = pending;
    button.addEventListener("click", () => submit(action));
    return button;
  }));
}

async function refresh(showLoading = false) {
  const current = revision;
  const reading = ++readId;
  if (!contract) {
    get("settings").open = true;
    message("connection-status", target === chain.chainId
      ? "Paleiskite node src/delivery.mjs deploy ir atnaujinkite puslapį arba pasirinkite kitą sutartį."
      : "Įveskite „Sepolia“ sutarties adresą.");
    return;
  }
  if (!wallet) {
    message("connection-status", "Idiekite MetaMask pletini ir atnaujinkite puslapi.", true);
    return;
  }
  if (chainId !== target) {
    message("connection-status", `Perjunkite piniginę į „${networks[target].chainName}“ tinklą.`, true);
    return;
  }
  if (showLoading) message("connection-status", "Skaitomi sutarties duomenys…");
  const address = contract;
  const owner = account;
  try {
    const block = await request("eth_blockNumber");
    const call = (name, args = "") => request("eth_call", [{ to: address, data: "0x" + selector[name] + args }, block]);
    const code = await request("eth_getCode", [address, block]);
    if (code === "0x") throw new Error(target === chain.chainId
      ? "Sutartis nerasta. Jei „Anvil“ paleistas iš naujo, įdiekite sutartį ir atnaujinkite puslapį."
      : "Šiame tinkle sutarties šiuo adresu nėra.");
    const [product, price, seller, buyer, courier, state, escrow, credit] = await Promise.all([
      call("product"), call("price"), call("seller"), call("buyer"), call("courier"),
      call("state"), call("escrow"), owner ? call("credit", word(owner)) : "0x0"
    ]);
    const readAddress = result => {
      if (!/^0x0{24}[0-9a-f]{40}$/i.test(result)) throw new Error("Sutartis grazino netinkama adresa.");
      return "0x" + result.slice(-40).toLowerCase();
    };
    const stateNumber = Number(BigInt(state));
    if (stateNumber < 0 || stateNumber >= stateNames.length) throw new Error("Neatpažįstama sutarties būsena.");
    // Older deployments must still allow withdrawals.
    const supportsDeadlines = code.toLowerCase().includes(selector.deadline);
    const deadline = supportsDeadlines ? Number(BigInt(await call("deadline"))) : 0;
    const clock = deadline ? await readNetworkTime() : null;
    const recipient = stateNumber === 5 ? readAddress(buyer) : readAddress(seller);
    const payoutPending = [4, 5].includes(stateNumber) &&
      BigInt(await call("credit", word(recipient))) > 0n;
    if (current !== revision || reading !== readId) return;
    order = {
      deadline, clock, payoutPending, supportsDeadlines,
      product: decodeText(product), price: BigInt(price), state: stateNumber,
      seller: readAddress(seller), buyer: readAddress(buyer), courier: readAddress(courier),
      escrow: BigInt(escrow), credit: BigInt(credit)
    };
    saveSelection();
    get("contract-address").value = contract;
    get("settings").open = false;
    message("connection-status", code.toLowerCase().includes(selector.claimPayment) ? "" : "Ankstesnė sutartis be gavimo termino. Naujai versijai paleiskite node src/delivery.mjs deploy.");
    render();
  } catch (error) {
    if (current !== revision || reading !== readId) return;
    order = null;
    get("settings").open = true;
    render();
    message("connection-status", describe(error), true);
  }
}

function contextChanged() {
  ++revision;
  order = null;
  get("courier-address").value = "";
  delete get("courier-address").dataset.edited;
  get("courier-address").removeAttribute("aria-invalid");
  message("courier-error", "");
  message("connection-status", "");
  render();
  return refresh(true);
}

async function checkLocalNonce(hash, from) {
  const [transaction, next] = await Promise.all([
    request("eth_getTransactionByHash", [hash]),
    request("eth_getTransactionCount", [from, "pending"])
  ]);
  if (transaction?.blockNumber === null && BigInt(transaction.nonce) > BigInt(next)) {
    message("transaction-status",
      `Operacija laukia eilėje. „Anvil“ laukia numerio ${BigInt(next)}, o ši operacija turi numerį ${BigInt(transaction.nonce)}. Patikrinkite „MetaMask“ veiklą prieš kartodami veiksmą. ${hash}`, true);
  }
}

async function submit(action) {
  if (pending || chainId !== target || !availableActions().some(([name]) => name === action)) return;
  const context = revision;
  const transactionChain = target;
  const from = account;
  const to = contract;
  let hash;
  const transaction = { from, to, data: "0x" + selector[action] };
  if (action === "order") transaction.value = quantity(order.price);
  if (action === "confirm") {
    const courier = get("courier-address").value.trim().toLowerCase();
    if (!isAddress(courier) || [zero, order.seller, order.buyer].includes(courier)) {
      get("courier-address").setAttribute("aria-invalid", "true");
      message("courier-error", "Įveskite galiojantį adresą, kuris skiriasi nuo pardavėjo ir pirkėjo adresų.", true);
      get("courier-address").focus();
      return;
    }
    transaction.data += word(courier);
  }
  pending = true;
  const explorer = get("transaction-explorer");
  explorer.hidden = true;
  render();
  message("transaction-status", "Patvirtinkite operaciją „MetaMask“ lange…");
  try {
    const [accounts, network] = await Promise.all([request("eth_accounts"), request("eth_chainId")]);
    if (context !== revision || accounts[0]?.toLowerCase() !== from || network !== transactionChain) {
      await syncWallet();
      throw new Error("Pasikeitė paskyra, tinklas arba sutartis. Patikrinkite duomenis ir pasirinkite veiksmą iš naujo.");
    }
    hash = await request("eth_sendTransaction", [transaction]);
    if (transactionChain === sepolia && /^0x[0-9a-f]{64}$/i.test(hash)) {
      explorer.href = `${networks[sepolia].blockExplorerUrls[0]}/tx/${hash}`;
      explorer.hidden = false;
    }
    message("transaction-status", `Laukiama tinklo patvirtinimo. Operacija ${hash}`);
    const deadline = Date.now() + 90_000;
    let checkQueue = transactionChain === chain.chainId;
    while (Date.now() < deadline) {
      if (chainId === transactionChain) {
        const receipt = await request("eth_getTransactionReceipt", [hash]);
        if (receipt) {
          if (BigInt(receipt.status) !== 1n) throw new Error("Tinklas atmetė operaciją.");
          message("transaction-status", `Operacija patvirtinta. ${hash}`);
          return;
        }
        if (checkQueue) {
          checkQueue = false;
          // An optional diagnostic must never interrupt receipt polling.
          await checkLocalNonce(hash, from).catch(() => {});
        }
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    message("transaction-status",
      "Kvitas dar negautas. Prieš kartodami veiksmą patikrinkite „MetaMask“ veiklą ir atnaujinkite duomenis. " + hash);
  } catch (error) {
    message("transaction-status", describe(error) + (hash ? ` Operacija ${hash}` : ""), true);
  } finally {
    await refresh();
    pending = false;
    render();
  }
}

async function syncWallet() {
  const version = ++walletChanges;
  const [accounts, network] = await Promise.all([request("eth_accounts"), request("eth_chainId")]);
  if (version !== walletChanges) return;
  account = accounts[0]?.toLowerCase() ?? "";
  chainId = network;
  await contextChanged();
}

get("contract-form").addEventListener("submit", event => {
  event.preventDefault();
  const address = get("contract-address").value.trim().toLowerCase();
  if (!isAddress(address) || address === zero) {
    get("contract-address").setAttribute("aria-invalid", "true");
    message("connection-status", "Įveskite galiojantį sutarties adresą.", true);
    return;
  }
  get("contract-address").removeAttribute("aria-invalid");
  contract = address;
  contextChanged();
});
get("contract-address").addEventListener("input", () => {
  if (get("contract-address").hasAttribute("aria-invalid")) {
    get("contract-address").removeAttribute("aria-invalid");
    message("connection-status", "");
  }
  // Keep the loaded order until the user submits a new address.
});
get("refresh").addEventListener("click", () => refresh(true));
get("courier-address").addEventListener("input", () => {
  get("courier-address").dataset.edited = "true";
  get("courier-address").removeAttribute("aria-invalid");
  get("courier-help").textContent = "";
  message("courier-error", "");
});
get("connect").addEventListener("click", async () => {
  if (walletRequestPending) return;
  if (!wallet) {
    message("connection-status", "Įdiekite „MetaMask“ plėtinį ir atnaujinkite puslapį.", true);
    return;
  }
  const disconnect = Boolean(account);
  walletRequestPending = true;
  render();
  try {
    if (disconnect) {
      await request("wallet_revokePermissions", [{ eth_accounts: {} }]);
    } else {
      await request("eth_requestAccounts");
    }
    await syncWallet();
    if (disconnect && account) throw new Error("„MetaMask“ vis dar suteikia svetainei prieigą prie paskyros.");
  } catch (error) {
    message("connection-status", describe(error), true);
  } finally {
    walletRequestPending = false;
    render();
  }
});
get("switch-network").addEventListener("click", async () => {
  const chain = networks[target];
  try {
    try {
      await request("wallet_switchEthereumChain", [{ chainId: chain.chainId }]);
    } catch (error) {
      if (Number(error.code) !== 4902) throw error;
      await request("wallet_addEthereumChain", [chain]);
      await request("wallet_switchEthereumChain", [{ chainId: chain.chainId }]);
    }
    await syncWallet();
  } catch (error) {
    message("connection-status", describe(error), true);
  }
});

// A manual selection survives reloads. The default always follows the latest deployment.
function saveSelection() {
  const url = new URL(location.href);
  if (contract === deployment?.address && target === deployment.chainId) {
    url.searchParams.delete("contract");
    url.searchParams.delete("network");
  } else {
    url.searchParams.set("contract", contract);
    url.searchParams.set("network", target === sepolia ? "sepolia" : "anvil");
  }
  history.replaceState(null, "", url);
}

function selectContract(network, address) {
  target = network;
  contract = address;
  get("target-network").value = target;
  get("contract-address").value = contract;
  get("contract-address").removeAttribute("aria-invalid");
}

async function loadDeployment() {
  const response = await fetch("./contract.json", { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Nepavyko perskaityti sutarties nustatymų.");
  const config = await response.json();
  if (!isAddress(config.address) || config.address.toLowerCase() === zero ||
      !Object.hasOwn(networks, config.chainId) || !Array.isArray(config.abi)) {
    throw new Error("Patikrinkite contract.json arba iš naujo paleiskite diegimo komandą.");
  }
  // Match the Solidity ABI to Forge's four-byte function selectors.
  for (const fn of config.abi.filter(entry => entry.type === "function")) {
    const signature = fn.name + "(" + fn.inputs.map(input => input.type).join(",") + ")";
    const id = config.selectors?.[signature];
    if (Object.hasOwn(selector, fn.name) && /^[a-f0-9]{8}$/i.test(id)) selector[fn.name] = id;
  }
  config.address = config.address.toLowerCase();
  return config;
}

get("target-network").addEventListener("change", event => {
  const network = event.target.value;
  selectContract(network, deployment?.chainId === network ? deployment.address : "");
  contextChanged();
});

get("latest").addEventListener("click", () => {
  selectContract(deployment.chainId, deployment.address);
  contextChanged();
});

async function start() {
  let configError;
  try {
    deployment = await loadDeployment();
  } catch (error) {
    configError = error;
  }
  const address = params.get("contract")?.toLowerCase();
  if (isAddress(address) && address !== zero) {
    selectContract(target, address);
  } else if (deployment && !params.has("network")) {
    selectContract(deployment.chainId, deployment.address);
  } else {
    selectContract(target, deployment?.chainId === target ? deployment.address : "");
  }
  if (wallet) await syncWallet();
  else await contextChanged();
  if (configError && !contract) message("connection-status", describe(configError), true);
}

function walletChanged() {
  account = "";
  chainId = "";
  order = null;
  ++revision;
  render();
  syncWallet().catch(error => message("connection-status", describe(error), true));
}

if (wallet) {
  wallet.on("accountsChanged", walletChanged);
  wallet.on("chainChanged", walletChanged);
  wallet.on("disconnect", () => {
    ++walletChanges;
    account = "";
    chainId = "";
    contextChanged();
  });
}
render();
await start().catch(error => message("connection-status", describe(error), true));
