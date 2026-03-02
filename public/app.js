class AppCurrencyService {
  constructor(defaultSymbol = '$') {
    this.current = defaultSymbol;
    this.subscribers = new Set();
  }

  next(symbol) {
    this.current = symbol;
    this.subscribers.forEach((callback) => callback(symbol));
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    callback(this.current);
    return () => this.subscribers.delete(callback);
  }
}

class Account {
  constructor(data) {
    this.id = data.id;
    this.type = data.type;
    this.name = data.name;
  }

  renderValue(_currencySymbol) {
    return '';
  }

  renderAction() {
    return '';
  }
}

class SavingsAccount extends Account {
  constructor(data) {
    super(data);
    this.balance = data.balance;
  }

  renderValue(currencySymbol) {
    return `Balance: ${currencySymbol}${this.balance.toFixed(2)}`;
  }

  renderAction() {
    return 'Deposit';
  }
}

class LoanAccount extends Account {
  constructor(data) {
    super(data);
    this.remainingPrincipal = data.remainingPrincipal;
  }

  renderValue(currencySymbol) {
    return `Remaining Principal: ${currencySymbol}${this.remainingPrincipal.toFixed(2)}`;
  }

  renderAction() {
    return 'Pay Off';
  }
}

class CreditCardAccount extends Account {
  constructor(data) {
    super(data);
    this.balance = data.balance;
    this.billGenerationDate = new Date(data.billGenerationDate);
    this.paymentDueDate = new Date(data.paymentDueDate);
  }

  isPaymentDueSoon(now = new Date()) {
    const delta = this.paymentDueDate.getTime() - now.getTime();
    const days = delta / (1000 * 60 * 60 * 24);
    return days >= 0 && days <= 3;
  }

  renderValue(currencySymbol) {
    return `Balance: ${currencySymbol}${this.balance.toFixed(2)}`;
  }

  renderDates() {
    return `Bill Date: ${this.billGenerationDate.toLocaleDateString()} · Due: ${this.paymentDueDate.toLocaleDateString()}`;
  }
}

const state = {
  currency: new AppCurrencyService('$'),
  accounts: [],
  transactions: [],
  selectedKind: 'income'
};

const accountContainer = document.getElementById('account-cards');
const currencySwitcher = document.getElementById('currency-switcher');
const title = document.getElementById('dashboard-title');
const toggle = document.getElementById('transaction-kind-toggle');
const form = document.getElementById('transaction-form');
const sourceGroup = document.getElementById('source-field-group');
const destinationGroup = document.getElementById('destination-field-group');
const sourceAccountSelect = document.getElementById('source-account');
const destinationAccountSelect = document.getElementById('destination-account');
const commandPalette = document.getElementById('command-palette');
const quickEntryForm = document.getElementById('quick-entry-form');
const quickEntryInput = document.getElementById('quick-entry');
let analyticsChart;

const accountFactory = (data) => {
  if (data.type === 'savings') return new SavingsAccount(data);
  if (data.type === 'loan') return new LoanAccount(data);
  if (data.type === 'credit-card') return new CreditCardAccount(data);
  return new Account(data);
};

const setZeroStatePrompt = () => {
  const expense = state.transactions.find((txn) => txn.kind === 'expense');
  const now = new Date();

  if (!expense) {
    title.textContent = 'WHAT DID YOU SPEND TODAY?';
    title.classList.add('zero-state');
    return;
  }

  const lastExpenseAt = new Date(expense.timestamp);
  const within24Hours = now.getTime() - lastExpenseAt.getTime() <= 24 * 60 * 60 * 1000;

  if (within24Hours) {
    title.textContent = 'NET WORTH';
    title.classList.remove('zero-state');
  } else {
    title.textContent = 'WHAT DID YOU SPEND TODAY?';
    title.classList.add('zero-state');
  }
};

const updateAccountSelectOptions = () => {
  const options = state.accounts
    .map((account) => `<option value="${account.id}">${account.name}</option>`)
    .join('');
  sourceAccountSelect.innerHTML = options;
  destinationAccountSelect.innerHTML = options;
};

const renderAccounts = (currencySymbol) => {
  accountContainer.innerHTML = '';

  state.accounts.forEach((account) => {
    const card = document.createElement('article');
    card.className = 'account-card';

    const heading = document.createElement('h3');
    heading.textContent = account.name;

    const value = document.createElement('p');
    value.textContent = account.renderValue(currencySymbol);

    const meta = document.createElement('p');
    meta.className = 'meta';
    meta.textContent = account.type.toUpperCase();

    card.append(heading, value, meta);

    if (account instanceof CreditCardAccount) {
      const dates = document.createElement('p');
      dates.className = 'meta';
      dates.textContent = account.renderDates();
      card.appendChild(dates);
      if (account.isPaymentDueSoon()) {
        card.classList.add('due-soon');
      }
    }

    const actionText = account.renderAction();
    if (actionText) {
      const action = document.createElement('button');
      action.textContent = actionText;
      card.appendChild(action);
    }

    accountContainer.appendChild(card);
  });
};

const renderChart = () => {
  const ctx = document.getElementById('analytics-chart');

  const income = state.transactions
    .filter((txn) => txn.kind === 'income')
    .reduce((sum, txn) => sum + Number(txn.amount), 0);

  const expense = state.transactions
    .filter((txn) => txn.kind === 'expense')
    .reduce((sum, txn) => sum + Number(txn.amount), 0);

  const transfer = state.transactions
    .filter((txn) => txn.kind === 'transfer')
    .reduce((sum, txn) => sum + Number(txn.amount), 0);

  if (analyticsChart) analyticsChart.destroy();

  analyticsChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Income', 'Expense', 'Transfer'],
      datasets: [
        {
          label: 'Transaction Totals',
          data: [income, expense, transfer],
          backgroundColor: ['#000000', '#757575', '#e0e0e0'],
          borderColor: '#000000',
          borderWidth: 1
        }
      ]
    },
    options: {
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          grid: {
            color: '#e0e0e0'
          },
          ticks: {
            color: '#000000'
          }
        },
        x: {
          grid: {
            display: false
          },
          ticks: {
            color: '#000000'
          }
        }
      }
    }
  });
};

const syncUI = () => {
  setZeroStatePrompt();
  renderChart();
};

const setTransactionKind = (kind) => {
  state.selectedKind = kind;
  Array.from(toggle.querySelectorAll('button')).forEach((button) => {
    button.classList.toggle('active', button.dataset.kind === kind);
  });

  if (kind === 'transfer') {
    sourceGroup.querySelector('label').textContent = 'From Account';
    destinationGroup.classList.remove('hidden');
  } else if (kind === 'income') {
    sourceGroup.querySelector('label').textContent = 'Account +';
    destinationGroup.classList.add('hidden');
  } else {
    sourceGroup.querySelector('label').textContent = 'Account -';
    destinationGroup.classList.add('hidden');
  }
};

const submitTransaction = async (payload) => {
  const response = await fetch('/account/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const created = await response.json();
  state.transactions.unshift(created);
  syncUI();
};

toggle.addEventListener('click', (event) => {
  const target = event.target;
  if (target.tagName === 'BUTTON') {
    setTransactionKind(target.dataset.kind);
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(form);

  await submitTransaction({
    kind: state.selectedKind,
    amount: Number(data.get('amount')),
    sourceAccountId: data.get('sourceAccountId'),
    destinationAccountId: state.selectedKind === 'transfer' ? data.get('destinationAccountId') : null,
    note: data.get('note')
  });

  form.reset();
});

currencySwitcher.addEventListener('change', () => {
  state.currency.next(currencySwitcher.value);
});

state.currency.subscribe((symbol) => {
  renderAccounts(symbol);
});

document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    commandPalette.classList.remove('hidden');
    quickEntryInput.focus();
  }

  if (event.key === 'Escape') {
    commandPalette.classList.add('hidden');
  }
});

quickEntryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const command = quickEntryInput.value.trim();
  const [kind, amountRaw, ...noteParts] = command.split(' ');
  const note = noteParts.join(' ');
  const amount = Number(amountRaw);

  if (!['income', 'expense', 'transfer'].includes(kind) || Number.isNaN(amount)) {
    return;
  }

  const sourceAccountId = state.accounts[0]?.id;
  const destinationAccountId = kind === 'transfer' ? state.accounts[1]?.id : null;

  await submitTransaction({ kind, amount, sourceAccountId, destinationAccountId, note });
  quickEntryInput.value = '';
  commandPalette.classList.add('hidden');
});

const initialize = async () => {
  const [accountsResponse, transactionsResponse] = await Promise.all([
    fetch('/account'),
    fetch('/account/transactions')
  ]);

  const accountData = await accountsResponse.json();
  const transactionData = await transactionsResponse.json();
  state.accounts = accountData.map(accountFactory);
  state.transactions = transactionData;

  updateAccountSelectOptions();
  setTransactionKind('income');
  renderAccounts('$');
  syncUI();
};

initialize();
