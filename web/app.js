// Selectors from the ABI of contracts/Delivery.sol.
const selector = {
  product: "bf9ce952", price: "a035b1fe", seller: "08551a53", buyer: "7150d8ae",
  courier: "50a7f7d3", state: "c19d93fb", escrow: "e2fdcc17", credit: "d5d44d80",
  order: "bf15071d", confirm: "eb4dd8f2", markDelivered: "597825d0",
  accept: "2852b71c", cancel: "ea8a1af0", withdraw: "3ccfd60b"
};
const errors = {
  "82b42900": "Ši paskyra neturi teisės atlikti veiksmo.",
  "de4168ba": "Veiksmas negalimas dabartinėje užsakymo būsenoje.",
  "b4fa3fb3": "Netinkama įmoka arba kurjerio adresas.",
  "d0d04f60": "Šiai paskyrai nėra atsiimamų lėšų.",
  "90b8ec18": "Lėšų pervesti nepavyko."
};
const stateNames = ["Paskelbta", "Užsakyta", "Patvirtinta", "Pristatyta", "Užbaigta", "Atšaukta"];
const chain = {
  chainId: "0x539",
  chainName: "Vietinis Anvil",
  rpcUrls: ["http://127.0.0.1:8545"],
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
};
const zero = "0x" + "0".repeat(40);
const injected = window.ethereum;
const wallet = (injected?.providers ?? [injected]).find(provider => provider?.isMetaMask);
const get = id => document.getElementById(id);
let account = "";
let chainId = "";
let contract = "";
let order = null;
let revision = 0;
let readId = 0;
let walletChanges = 0;
let pending = false;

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

function availableActions() {
  if (!order || !account) return [];
  const actions = [];
  if (order.state === 0 && account !== order.seller) actions.push(["order", "Pirkti"]);
  if (order.state === 1 && account === order.seller) actions.push(["confirm", "Patvirtinti ir paskirti kurjerį"]);
  if (order.state === 1 && account === order.buyer) actions.push(["cancel", "Atšaukti užsakymą"]);
  if (order.state === 2 && account === order.courier) actions.push(["markDelivered", "Pažymėti pristatyta"]);
  if (order.state === 3 && account === order.buyer) actions.push(["accept", "Patvirtinti gavimą"]);
  if (order.credit > 0n) actions.push(["withdraw", "Atsiimti lėšas"]);
  return actions;
}

function render() {
  get("account").textContent = account || "Neprisijungta";
  get("network").textContent = chainId === chain.chainId ? "Vietinis Anvil (1337)"
    : chainId ? `Netinkamas tinklas (${Number(chainId)})` : "—";
  get("switch-network").hidden = !chainId || chainId === chain.chainId;
  get("order").hidden = !order;
  if (!order) return;

  const role = account === order.seller ? "Pardavėjas" : account === order.buyer ? "Pirkėjas"
    : account === order.courier ? "Kurjeris" : account ? "Stebėtojas" : "Neprisijungta";
  const values = {
    product: order.product, state: stateNames[order.state], role,
    price: formatAmount(order.price), escrow: formatAmount(order.escrow), credit: formatAmount(order.credit),
    seller: order.seller, buyer: order.buyer === zero ? "—" : order.buyer,
    courier: order.courier === zero ? "—" : order.courier
  };
  for (const [id, value] of Object.entries(values)) get(id).textContent = value;
  const actions = availableActions();
  get("courier-field").hidden = !actions.some(([action]) => action === "confirm");
  get("courier-address").disabled = pending;
  get("actions").replaceChildren(...actions.map(([action, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.disabled = pending;
    button.addEventListener("click", () => submit(action));
    return button;
  }));
}

async function refresh(showLoading = false) {
  const current = revision;
  const reading = ++readId;
  if (!wallet || chainId !== chain.chainId || !contract) return;
  if (showLoading) message("connection-status", "Skaitomi sutarties duomenys…");
  const address = contract;
  const owner = account;
  try {
    const block = await request("eth_blockNumber");
    const call = (name, args = "") => request("eth_call", [{ to: address, data: "0x" + selector[name] + args }, block]);
    const code = await request("eth_getCode", [address, block]);
    if (code === "0x") throw new Error("Šiame tinkle sutarties šiuo adresu nėra.");
    const [product, price, seller, buyer, courier, state, escrow, credit] = await Promise.all([
      call("product"), call("price"), call("seller"), call("buyer"), call("courier"),
      call("state"), call("escrow"), owner ? call("credit", word(owner)) : "0x0"
    ]);
    const readAddress = result => "0x" + result.slice(-40).toLowerCase();
    const stateNumber = Number(BigInt(state));
    if (stateNumber < 0 || stateNumber >= stateNames.length) throw new Error("Neatpažįstama sutarties būsena.");
    if (current !== revision || reading !== readId) return;
    order = {
      product: decodeText(product), price: BigInt(price), state: stateNumber,
      seller: readAddress(seller), buyer: readAddress(buyer), courier: readAddress(courier),
      escrow: BigInt(escrow), credit: BigInt(credit)
    };
    message("connection-status", "");
    render();
  } catch (error) {
    if (current !== revision || reading !== readId) return;
    order = null;
    render();
    message("connection-status", describe(error), true);
  }
}

function contextChanged() {
  ++revision;
  order = null;
  get("courier-address").value = "";
  message("connection-status", "");
  render();
  return refresh(true);
}

async function submit(action) {
  if (pending || chainId !== chain.chainId || !availableActions().some(([name]) => name === action)) return;
  const context = revision;
  const from = account;
  const to = contract;
  let hash;
  const transaction = { from, to, data: "0x" + selector[action] };
  if (action === "order") transaction.value = quantity(order.price);
  if (action === "confirm") {
    const courier = get("courier-address").value.trim().toLowerCase();
    if (!isAddress(courier) || [zero, order.seller, order.buyer].includes(courier)) {
      message("transaction-status", "Įveskite atskirą galiojantį kurjerio adresą.", true);
      return;
    }
    transaction.data += word(courier);
  }
  pending = true;
  render();
  message("transaction-status", "Patvirtinkite operaciją „MetaMask“ lange…");
  try {
    const [accounts, network] = await Promise.all([request("eth_accounts"), request("eth_chainId")]);
    if (context !== revision || accounts[0]?.toLowerCase() !== from || network !== chain.chainId) {
      await syncWallet();
      throw new Error("Pasikeitė paskyra, tinklas arba sutartis. Patikrinkite duomenis ir pasirinkite veiksmą iš naujo.");
    }
    hash = await request("eth_sendTransaction", [transaction]);
    message("transaction-status", `Laukiama tinklo patvirtinimo. Operacija ${hash}`);
    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      if (chainId === chain.chainId) {
        const receipt = await request("eth_getTransactionReceipt", [hash]);
        if (receipt) {
          if (BigInt(receipt.status) !== 1n) throw new Error("Tinklas atmetė operaciją.");
          message("transaction-status", `Operacija patvirtinta. ${hash}`);
          return;
        }
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    throw new Error("Operacijos kvitas dar negautas. Patikrinkite operaciją „MetaMask“.");
  } catch (error) {
    message("transaction-status", describe(error) + (hash ? ` Operacija ${hash}` : ""), true);
  } finally {
    await refresh();
    pending = false;
    render();
  }
}

async function syncWallet() {
  const version = walletChanges;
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
    message("connection-status", "Įveskite galiojantį sutarties adresą.", true);
    return;
  }
  contract = address;
  contextChanged();
});
get("contract-address").addEventListener("input", () => {
  if (contract && get("contract-address").value.trim().toLowerCase() !== contract) {
    contract = "";
    contextChanged();
  }
});
get("refresh").addEventListener("click", () => refresh(true));
get("connect").addEventListener("click", async () => {
  if (!wallet) {
    message("connection-status", "Įdiekite „MetaMask“ plėtinį ir atnaujinkite puslapį.", true);
    return;
  }
  try {
    await request("eth_requestAccounts");
    await syncWallet();
  } catch (error) {
    message("connection-status", describe(error), true);
  }
});
get("switch-network").addEventListener("click", async () => {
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

if (wallet) {
  wallet.on("accountsChanged", accounts => {
    ++walletChanges;
    account = accounts[0]?.toLowerCase() ?? "";
    contextChanged();
  });
  wallet.on("chainChanged", network => {
    ++walletChanges;
    chainId = network;
    contextChanged();
  });
  wallet.on("disconnect", () => {
    ++walletChanges;
    account = "";
    chainId = "";
    contextChanged();
  });
  syncWallet().catch(error => message("connection-status", describe(error), true));
}
render();
