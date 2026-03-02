import express from 'express';

const router = express.Router();

const today = new Date();
const inTwoDays = new Date(today);
inTwoDays.setDate(today.getDate() + 2);

const accounts = [
  {
    id: 'sav-1',
    type: 'savings',
    name: 'Emergency Fund',
    balance: 18500.35,
    actionLabel: 'Deposit'
  },
  {
    id: 'loan-1',
    type: 'loan',
    name: 'Home Improvement Loan',
    remainingPrincipal: 24650.0,
    actionLabel: 'Pay Off'
  },
  {
    id: 'cc-1',
    type: 'credit-card',
    name: 'Travel Credit Card',
    balance: 920.72,
    billGenerationDate: today.toISOString(),
    paymentDueDate: inTwoDays.toISOString()
  }
];

const transactions = [];

router.get('/', (_req, res) => {
  res.json(accounts);
});

router.get('/transactions', (_req, res) => {
  res.json(transactions);
});

router.post('/transactions', (req, res) => {
  const { kind, amount, sourceAccountId, destinationAccountId, note, timestamp } = req.body;

  if (!kind || !amount || Number(amount) <= 0) {
    return res.status(400).json({ message: 'kind and a positive amount are required.' });
  }

  const newTransaction = {
    id: `txn-${Date.now()}`,
    kind,
    amount: Number(amount),
    sourceAccountId: sourceAccountId || null,
    destinationAccountId: destinationAccountId || null,
    note: note || '',
    timestamp: timestamp ? new Date(timestamp).toISOString() : new Date().toISOString()
  };

  transactions.unshift(newTransaction);
  return res.status(201).json(newTransaction);
});

export default router;
