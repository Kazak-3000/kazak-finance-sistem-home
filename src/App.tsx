import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Trash2, TrendingDown, TrendingUp,
  Wallet, AlertCircle, CheckCircle2, Clock, Calculator,
  PieChart, ArrowDownCircle, ArrowUpCircle, Zap, History,
  RefreshCw, Target, Banknote, Receipt, Percent,
  ChevronRight, FileText, Coins, ArrowRight, Split
} from 'lucide-react';
import { PieChart as RePieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

// Types
interface Payment {
  id: string;
  name: string;
  amount: number;
  category: string;
  priority: 'high' | 'medium' | 'low';
  recurring: boolean;
  status: 'pending' | 'paid' | 'insufficient';
  dueDate: string;
}

interface Income {
  id: string;
  source: string;
  amount: number;
  date: string;
}

interface Transaction {
  id: string;
  type: 'income' | 'payment';
  description: string;
  amount: number;
  date: string;
  balance: number;
}

// Utility
const generateId = () => Math.random().toString(36).substr(2, 9);
const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 }).format(amount);

const CATEGORIES = [
  { value: 'housing', label: '🏠 Жильё', color: '#6366f1' },
  { value: 'food', label: '🍕 Еда', color: '#f59e0b' },
  { value: 'transport', label: '🚗 Транспорт', color: '#10b981' },
  { value: 'utilities', label: '💡 Коммуналка', color: '#3b82f6' },
  { value: 'subscription', label: '📱 Подписки', color: '#8b5cf6' },
  { value: 'credit', label: '💳 Кредиты', color: '#ef4444' },
  { value: 'savings', label: '💰 Накопления', color: '#14b8a6' },
  { value: 'other', label: '📦 Прочее', color: '#6b7280' },
];

const PRIORITY_CONFIG = {
  high: { label: 'Высокий', color: '#ef4444', bgColor: 'rgba(239,68,68,0.15)' },
  medium: { label: 'Средний', color: '#f59e0b', bgColor: 'rgba(245,158,11,0.15)' },
  low: { label: 'Низкий', color: '#10b981', bgColor: 'rgba(16,185,129,0.15)' },
};

// Initial data
const INITIAL_PAYMENTS: Payment[] = [
  { id: '1', name: 'Аренда квартиры', amount: 35000, category: 'housing', priority: 'high', recurring: true, status: 'pending', dueDate: '2026-01-05' },
  { id: '2', name: 'Коммунальные услуги', amount: 7500, category: 'utilities', priority: 'high', recurring: true, status: 'pending', dueDate: '2026-01-10' },
  { id: '3', name: 'Продукты', amount: 15000, category: 'food', priority: 'medium', recurring: true, status: 'pending', dueDate: '2026-01-07' },
  { id: '4', name: 'Кредит', amount: 22000, category: 'credit', priority: 'high', recurring: true, status: 'pending', dueDate: '2026-01-15' },
  { id: '5', name: 'Интернет + ТВ', amount: 1200, category: 'subscription', priority: 'low', recurring: true, status: 'pending', dueDate: '2026-01-20' },
  { id: '6', name: 'Мобильная связь', amount: 700, category: 'subscription', priority: 'low', recurring: true, status: 'pending', dueDate: '2026-01-18' },
];

const INITIAL_INCOME: Income[] = [
  { id: '1', source: 'Зарплата', amount: 120000, date: '2026-01-01' },
];

export default function App() {
  const [payments, setPayments] = useState<Payment[]>(INITIAL_PAYMENTS);
  const [incomes, setIncomes] = useState<Income[]>(INITIAL_INCOME);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<'calculator' | 'dashboard' | 'payments' | 'income' | 'history'>('calculator');
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showAddIncome, setShowAddIncome] = useState(false);
  const [agentRunning, setAgentRunning] = useState(false);
  const [agentLog, setAgentLog] = useState<string[]>([]);

  // Calculator state
  const [calcAmount, setCalcAmount] = useState<string>('10000');
  const [calcNdsPercent, setCalcNdsPercent] = useState<string>('5');
  const [calcNdsIncluded, setCalcNdsIncluded] = useState<boolean>(true);
  const [calcUrnPercent, setCalcUrnPercent] = useState<string>('7');
  const [calcMyPercent, setCalcMyPercent] = useState<string>('8');
  const [calcHistory, setCalcHistory] = useState<Array<{id: string; amount: number; date: string; nds: number; remainder: number; urn: number; myMoney: number; final: number}>>([]);

  // New payment form
  const [newPayment, setNewPayment] = useState({
    name: '', amount: '', category: 'other', priority: 'medium' as Payment['priority'], recurring: false, dueDate: ''
  });

  // New income form
  const [newIncome, setNewIncome] = useState({ source: '', amount: '', date: '' });

  // Calculate totals
  const totalIncome = useMemo(() => incomes.reduce((sum, i) => sum + i.amount, 0), [incomes]);
  const totalPayments = useMemo(() => payments.reduce((sum, p) => sum + p.amount, 0), [payments]);
  const totalPaid = useMemo(() => payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0), [payments]);
  const remaining = totalIncome - totalPaid;
  const remainingAfterAll = totalIncome - totalPayments;

  // Calculator logic
  const calcResult = useMemo(() => {
    const amount = parseFloat(calcAmount) || 0;
    const ndsPercent = parseFloat(calcNdsPercent) || 0;
    const urnPercent = parseFloat(calcUrnPercent) || 0;
    const myPercent = parseFloat(calcMyPercent) || 0;

    if (amount <= 0) return null;

    let nds: number;
    let remainderAfterNds: number;

    if (calcNdsIncluded) {
      // НДС включён в сумму: Сумма = База × (1 + НДС%)
      nds = amount * ndsPercent / (100 + ndsPercent);
      remainderAfterNds = amount - nds;
    } else {
      // НДС начисляется сверху
      nds = amount * ndsPercent / 100;
      remainderAfterNds = amount - nds;
    }

    const totalPercent = urnPercent + myPercent;
    const urnAmount = remainderAfterNds * urnPercent / 100;
    const myMoneyAmount = remainderAfterNds * myPercent / 100;
    const totalDeducted = urnAmount + myMoneyAmount;
    const finalRemainder = remainderAfterNds - totalDeducted;

    return {
      amount,
      nds,
      ndsPercent,
      remainderAfterNds,
      totalPercent,
      totalDeducted,
      urnAmount,
      urnPercent,
      myMoneyAmount,
      myPercent,
      finalRemainder,
    };
  }, [calcAmount, calcNdsPercent, calcNdsIncluded, calcUrnPercent, calcMyPercent]);

  // Chart data for calculator
  const calcChartData = useMemo(() => {
    if (!calcResult) return [];
    return [
      { name: `НДС ${calcResult.ndsPercent}%`, value: calcResult.nds, color: '#ef4444' },
      { name: `УСН ${calcResult.urnPercent}%`, value: calcResult.urnAmount, color: '#f59e0b' },
      { name: `Мои деньги ${calcResult.myPercent}%`, value: calcResult.myMoneyAmount, color: '#10b981' },
      { name: 'Остаток', value: calcResult.finalRemainder, color: '#6366f1' },
    ];
  }, [calcResult]);

  // Save calc to history
  const saveCalcToHistory = () => {
    if (!calcResult) return;
    setCalcHistory(prev => [{
      id: generateId(),
      amount: calcResult.amount,
      date: new Date().toLocaleString('ru-RU'),
      nds: calcResult.nds,
      remainder: calcResult.remainderAfterNds,
      urn: calcResult.urnAmount,
      myMoney: calcResult.myMoneyAmount,
      final: calcResult.finalRemainder,
    }, ...prev].slice(0, 20));
  };

  // Agent logic - auto-distribute funds
  const runAgent = useCallback(() => {
    setAgentRunning(true);
    setAgentLog([]);
    const logs: string[] = [];
    let availableFunds = totalIncome;

    const sorted = [...payments].sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    const updatedPayments: Payment[] = [];
    const newTransactions: Transaction[] = [];
    let currentBalance = availableFunds;

    logs.push(`🤖 Агент запущен. Доступно: ${formatCurrency(availableFunds)}`);
    logs.push(`📋 Обработка ${sorted.length} платежей по приоритету...`);

    sorted.forEach((payment, index) => {
      setTimeout(() => {
        if (availableFunds >= payment.amount) {
          availableFunds -= payment.amount;
          currentBalance -= payment.amount;
          updatedPayments.push({ ...payment, status: 'paid' });
          logs.push(`✅ [${payment.name}] — ${formatCurrency(payment.amount)} — ОПЛАЧЕН`);
          newTransactions.push({
            id: generateId(), type: 'payment', description: payment.name,
            amount: payment.amount, date: new Date().toISOString().split('T')[0], balance: currentBalance
          });
        } else {
          updatedPayments.push({ ...payment, status: 'insufficient' });
          logs.push(`❌ [${payment.name}] — ${formatCurrency(payment.amount)} — НЕДОСТАТОЧНО СРЕДСТВ`);
        }
        setAgentLog([...logs]);
        if (index === sorted.length - 1) {
          setTimeout(() => {
            setPayments(updatedPayments);
            setTransactions(prev => [...newTransactions, ...prev]);
            logs.push(`━━━━━━━━━━━━━━━━━━━━━━━━`);
            logs.push(`💰 Остаток: ${formatCurrency(availableFunds)}`);
            logs.push(`🏁 Агент завершил работу`);
            setAgentLog([...logs]);
            setAgentRunning(false);
          }, 500);
        }
      }, (index + 1) * 600);
    });
  }, [payments, totalIncome]);

  // Add payment
  const addPayment = () => {
    if (!newPayment.name || !newPayment.amount) return;
    const payment: Payment = {
      id: generateId(),
      name: newPayment.name,
      amount: parseFloat(newPayment.amount),
      category: newPayment.category,
      priority: newPayment.priority,
      recurring: newPayment.recurring,
      status: 'pending',
      dueDate: newPayment.dueDate || new Date().toISOString().split('T')[0],
    };
    setPayments(prev => [...prev, payment]);
    setNewPayment({ name: '', amount: '', category: 'other', priority: 'medium', recurring: false, dueDate: '' });
    setShowAddPayment(false);
  };

  // Add income
  const addIncome = () => {
    if (!newIncome.source || !newIncome.amount) return;
    const income: Income = {
      id: generateId(),
      source: newIncome.source,
      amount: parseFloat(newIncome.amount),
      date: newIncome.date || new Date().toISOString().split('T')[0],
    };
    setIncomes(prev => [...prev, income]);
    setNewIncome({ source: '', amount: '', date: '' });
    setShowAddIncome(false);
  };

  const deletePayment = (id: string) => setPayments(prev => prev.filter(p => p.id !== id));
  const deleteIncome = (id: string) => setIncomes(prev => prev.filter(i => i.id !== id));

  const resetAll = () => {
    setPayments(prev => prev.map(p => ({ ...p, status: 'pending' })));
    setTransactions([]);
    setAgentLog([]);
  };

  // Chart data for dashboard
  const chartData = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    payments.forEach(p => {
      categoryTotals[p.category] = (categoryTotals[p.category] || 0) + p.amount;
    });
    return CATEGORIES
      .filter(c => categoryTotals[c.value])
      .map(c => ({ name: c.label, value: categoryTotals[c.value], color: c.color }));
  }, [payments]);

  const distributionPercent = totalIncome > 0 ? Math.min((totalPayments / totalIncome) * 100, 100) : 0;
  const paidPercent = totalIncome > 0 ? (totalPaid / totalIncome) * 100 : 0;

  return (
    <div className="min-h-screen text-white p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center glow-primary">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-indigo-200 bg-clip-text text-transparent">
              Финансовый Агент
            </h1>
            <p className="text-sm text-indigo-300/70">Автоматический расчёт платежей и налогов</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={resetAll}
            className="px-4 py-2 rounded-xl glass-card-light text-sm text-indigo-200 hover:text-white flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Сброс
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={runAgent}
            disabled={agentRunning}
            className={`px-5 py-2.5 rounded-xl font-medium flex items-center gap-2 ${
              agentRunning
                ? 'bg-indigo-500/30 text-indigo-300 cursor-wait'
                : 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white glow-primary'
            }`}
          >
            <Zap className={`w-4 h-4 ${agentRunning ? 'animate-pulse-glow' : ''}`} />
            {agentRunning ? 'Агент работает...' : 'Запустить агента'}
          </motion.button>
        </div>
      </motion.header>

      {/* Navigation Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {[
          { id: 'calculator' as const, label: 'Калькулятор', icon: <Percent className="w-4 h-4" /> },
          { id: 'dashboard' as const, label: 'Панель', icon: <PieChart className="w-4 h-4" /> },
          { id: 'payments' as const, label: 'Платежи', icon: <Receipt className="w-4 h-4" /> },
          { id: 'income' as const, label: 'Доходы', icon: <Banknote className="w-4 h-4" /> },
          { id: 'history' as const, label: 'История', icon: <History className="w-4 h-4" /> },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-indigo-500/20 text-white border border-indigo-500/30'
                : 'text-indigo-300/60 hover:text-indigo-200 hover:bg-white/5'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {/* ==================== CALCULATOR TAB ==================== */}
        {activeTab === 'calculator' && (
          <motion.div
            key="calculator"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            {/* Calculator Input Section */}
            <div className="glass-card p-6">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                  <Split className="w-5 h-5" />
                </div>
                Калькулятор распределения платежа
              </h3>

              {/* Amount Input */}
              <div className="mb-6">
                <label className="text-sm text-indigo-300/70 mb-2 block">Сумма поступления (₽)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={calcAmount}
                    onChange={e => setCalcAmount(e.target.value)}
                    placeholder="Введите сумму..."
                    className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white text-2xl font-bold placeholder-indigo-300/30 focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                  <span className="absolute right-5 top-1/2 -translate-y-1/2 text-indigo-300/40 text-lg">₽</span>
                </div>
                {/* Quick amounts */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {[5000, 10000, 25000, 50000, 100000, 250000, 500000].map(val => (
                    <button
                      key={val}
                      onClick={() => setCalcAmount(val.toString())}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        calcAmount === val.toString()
                          ? 'bg-indigo-500/30 text-indigo-200 border border-indigo-500/40'
                          : 'bg-white/5 text-indigo-300/60 hover:bg-white/10 hover:text-indigo-200'
                      }`}
                    >
                      {val.toLocaleString('ru-RU')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Settings Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* НДС % */}
                <div className="glass-card-light p-4">
                  <label className="text-xs text-indigo-300/70 mb-2 block">НДС (%)</label>
                  <input
                    type="number"
                    value={calcNdsPercent}
                    onChange={e => setCalcNdsPercent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-lg font-bold focus:outline-none focus:border-red-500/50"
                  />
                  <div className="flex gap-1 mt-2">
                    {[5, 10, 20].map(v => (
                      <button
                        key={v}
                        onClick={() => setCalcNdsPercent(v.toString())}
                        className={`px-2 py-1 rounded text-xs ${
                          calcNdsPercent === v.toString() ? 'bg-red-500/20 text-red-300' : 'bg-white/5 text-indigo-300/50 hover:bg-white/10'
                        }`}
                      >
                        {v}%
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 mt-3 text-xs text-indigo-300/60 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={calcNdsIncluded}
                      onChange={e => setCalcNdsIncluded(e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-indigo-500"
                    />
                    НДС включён в сумму
                  </label>
                </div>

                {/* УСН % */}
                <div className="glass-card-light p-4">
                  <label className="text-xs text-indigo-300/70 mb-2 block">УСН (%)</label>
                  <input
                    type="number"
                    value={calcUrnPercent}
                    onChange={e => setCalcUrnPercent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-lg font-bold focus:outline-none focus:border-amber-500/50"
                  />
                  <div className="flex gap-1 mt-2">
                    {[6, 7, 15].map(v => (
                      <button
                        key={v}
                        onClick={() => setCalcUrnPercent(v.toString())}
                        className={`px-2 py-1 rounded text-xs ${
                          calcUrnPercent === v.toString() ? 'bg-amber-500/20 text-amber-300' : 'bg-white/5 text-indigo-300/50 hover:bg-white/10'
                        }`}
                      >
                        {v}%
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-indigo-300/40 mt-3">от суммы после НДС</p>
                </div>

                {/* Мои деньги % */}
                <div className="glass-card-light p-4">
                  <label className="text-xs text-indigo-300/70 mb-2 block">Мои деньги (%)</label>
                  <input
                    type="number"
                    value={calcMyPercent}
                    onChange={e => setCalcMyPercent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-lg font-bold focus:outline-none focus:border-emerald-500/50"
                  />
                  <div className="flex gap-1 mt-2">
                    {[5, 8, 10, 15].map(v => (
                      <button
                        key={v}
                        onClick={() => setCalcMyPercent(v.toString())}
                        className={`px-2 py-1 rounded text-xs ${
                          calcMyPercent === v.toString() ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-indigo-300/50 hover:bg-white/10'
                        }`}
                      >
                        {v}%
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-indigo-300/40 mt-3">от суммы после НДС</p>
                </div>

                {/* Total % */}
                <div className="glass-card-light p-4 border border-indigo-500/20">
                  <label className="text-xs text-indigo-300/70 mb-2 block">Итого распределение</label>
                  <div className="text-2xl font-bold text-indigo-300">
                    {((parseFloat(calcUrnPercent) || 0) + (parseFloat(calcMyPercent) || 0)).toFixed(0)}%
                  </div>
                  <p className="text-xs text-indigo-300/40 mt-2">
                    от остатка после НДС
                  </p>
                  <div className="mt-3 pt-3 border-t border-white/5">
                    <p className="text-xs text-indigo-300/50">
                      Чистый остаток: <span className="text-white font-medium">{(100 - (parseFloat(calcUrnPercent) || 0) - (parseFloat(calcMyPercent) || 0)).toFixed(0)}%</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Results Section */}
            {calcResult && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {/* Step by step breakdown */}
                <div className="glass-card p-6">
                  <h3 className="text-lg font-bold mb-5 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-indigo-400" />
                    Расчёт пошагово
                  </h3>

                  <div className="space-y-4">
                    {/* Step 1: Input */}
                    <StepRow
                      step={1}
                      icon={<ArrowDownCircle className="w-5 h-5 text-blue-400" />}
                      label="Поступление"
                      value={formatCurrency(calcResult.amount)}
                      valueColor="text-blue-400"
                      description={`Сумма платежа${calcNdsIncluded ? ` (включая НДС ${calcResult.ndsPercent}%)` : ` (+ НДС ${calcResult.ndsPercent}%)`}`}
                    />

                    <Divider />

                    {/* Step 2: НДС */}
                    <StepRow
                      step={2}
                      icon={<Percent className="w-5 h-5 text-red-400" />}
                      label={`НДС ${calcResult.ndsPercent}%`}
                      value={`− ${formatCurrency(calcResult.nds)}`}
                      valueColor="text-red-400"
                      description={calcNdsIncluded
                        ? `${formatCurrency(calcResult.amount)} × ${calcResult.ndsPercent}/${100 + calcResult.ndsPercent} = ${formatCurrency(calcResult.nds)}`
                        : `${formatCurrency(calcResult.amount)} × ${calcResult.ndsPercent}% = ${formatCurrency(calcResult.nds)}`
                      }
                    />

                    <Divider />

                    {/* Step 3: Remainder after НДС */}
                    <StepRow
                      step={3}
                      icon={<Wallet className="w-5 h-5 text-indigo-400" />}
                      label="Остаток после НДС"
                      value={formatCurrency(calcResult.remainderAfterNds)}
                      valueColor="text-indigo-300"
                      description={`${formatCurrency(calcResult.amount)} − ${formatCurrency(calcResult.nds)} = ${formatCurrency(calcResult.remainderAfterNds)}`}
                      highlight
                    />

                    <Divider />

                    {/* Step 4: Total 15% breakdown */}
                    <div className="glass-card-light p-4 border-l-4 border-l-amber-500/50">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="w-7 h-7 rounded-lg bg-amber-500/15 flex items-center justify-center text-sm font-bold text-amber-400">4</span>
                        <span className="font-medium text-amber-300">
                          Распределение {calcResult.totalPercent}% от остатка
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ml-9">
                        <div className="bg-amber-500/5 rounded-xl p-3 border border-amber-500/10">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-amber-200/70">УСН {calcResult.urnPercent}%</span>
                            <span className="font-bold text-amber-400">− {formatCurrency(calcResult.urnAmount)}</span>
                          </div>
                          <p className="text-xs text-amber-300/40 mt-1">
                            {formatCurrency(calcResult.remainderAfterNds)} × {calcResult.urnPercent}% = {formatCurrency(calcResult.urnAmount)}
                          </p>
                        </div>
                        <div className="bg-emerald-500/5 rounded-xl p-3 border border-emerald-500/10">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-emerald-200/70">Мои деньги {calcResult.myPercent}%</span>
                            <span className="font-bold text-emerald-400">+ {formatCurrency(calcResult.myMoneyAmount)}</span>
                          </div>
                          <p className="text-xs text-emerald-300/40 mt-1">
                            {formatCurrency(calcResult.remainderAfterNds)} × {calcResult.myPercent}% = {formatCurrency(calcResult.myMoneyAmount)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <Divider />

                    {/* Final Result */}
                    <div className={`rounded-2xl p-5 border-2 ${
                      calcResult.finalRemainder >= 0
                        ? 'bg-emerald-500/5 border-emerald-500/20'
                        : 'bg-red-500/5 border-red-500/20'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            calcResult.finalRemainder >= 0 ? 'bg-emerald-500/15' : 'bg-red-500/15'
                          }`}>
                            <Coins className={`w-6 h-6 ${calcResult.finalRemainder >= 0 ? 'text-emerald-400' : 'text-red-400'}`} />
                          </div>
                          <div>
                            <div className="text-sm text-indigo-300/60">Финальный остаток</div>
                            <div className={`text-2xl font-bold ${calcResult.finalRemainder >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                              {formatCurrency(calcResult.finalRemainder)}
                            </div>
                          </div>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={saveCalcToHistory}
                          className="px-4 py-2 rounded-xl bg-indigo-500/20 text-indigo-200 text-sm font-medium hover:bg-indigo-500/30 transition-colors flex items-center gap-2"
                        >
                          <History className="w-4 h-4" /> Сохранить
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Visual Chart + Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Chart */}
                  <div className="glass-card p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <Target className="w-5 h-5 text-indigo-400" /> Визуализация
                    </h3>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <RePieChart>
                          <Pie
                            data={calcChartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={90}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {calcChartData.map((entry, index) => (
                              <Cell key={index} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              background: 'rgba(30, 27, 75, 0.95)',
                              border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: '12px',
                              color: '#fff',
                            }}
                            formatter={(value: number) => formatCurrency(value)}
                          />
                        </RePieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {calcChartData.map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: item.color }}></span>
                          <span className="text-indigo-200/70 truncate">{item.name}</span>
                          <span className="text-white ml-auto font-medium">{formatCurrency(item.value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Summary Table */}
                  <div className="glass-card p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <Calculator className="w-5 h-5 text-indigo-400" /> Сводка
                    </h3>
                    <div className="space-y-3">
                      <SummaryRow label="Поступление" value={formatCurrency(calcResult.amount)} color="text-blue-400" />
                      <SummaryRow label={`НДС (${calcResult.ndsPercent}%)`} value={`− ${formatCurrency(calcResult.nds)}`} color="text-red-400" />
                      <SummaryRow label="Остаток после НДС" value={formatCurrency(calcResult.remainderAfterNds)} color="text-indigo-300" bold />
                      <div className="border-t border-white/5 my-2"></div>
                      <SummaryRow label={`УСН (${calcResult.urnPercent}%)`} value={`− ${formatCurrency(calcResult.urnAmount)}`} color="text-amber-400" />
                      <SummaryRow label={`Мои деньги (${calcResult.myPercent}%)`} value={`− ${formatCurrency(calcResult.myMoneyAmount)}`} color="text-emerald-400" />
                      <SummaryRow label="Итого распределено" value={`− ${formatCurrency(calcResult.totalDeducted)}`} color="text-orange-300" />
                      <div className="border-t border-white/5 my-2"></div>
                      <SummaryRow
                        label="✅ Финальный остаток"
                        value={formatCurrency(calcResult.finalRemainder)}
                        color={calcResult.finalRemainder >= 0 ? 'text-emerald-400' : 'text-red-400'}
                        bold
                        large
                      />
                    </div>

                    {/* Percentages bar */}
                    <div className="mt-5">
                      <div className="text-xs text-indigo-300/50 mb-2">Распределение от поступления:</div>
                      <div className="h-6 rounded-full overflow-hidden flex">
                        <div
                          className="bg-red-500/70 flex items-center justify-center text-xs font-medium"
                          style={{ width: `${(calcResult.nds / calcResult.amount) * 100}%` }}
                        >
                          {((calcResult.nds / calcResult.amount) * 100).toFixed(1)}%
                        </div>
                        <div
                          className="bg-amber-500/70 flex items-center justify-center text-xs font-medium"
                          style={{ width: `${(calcResult.urnAmount / calcResult.amount) * 100}%` }}
                        >
                          {((calcResult.urnAmount / calcResult.amount) * 100).toFixed(1)}%
                        </div>
                        <div
                          className="bg-emerald-500/70 flex items-center justify-center text-xs font-medium"
                          style={{ width: `${(calcResult.myMoneyAmount / calcResult.amount) * 100}%` }}
                        >
                          {((calcResult.myMoneyAmount / calcResult.amount) * 100).toFixed(1)}%
                        </div>
                        <div
                          className="bg-indigo-500/70 flex items-center justify-center text-xs font-medium"
                          style={{ width: `${(calcResult.finalRemainder / calcResult.amount) * 100}%` }}
                        >
                          {((calcResult.finalRemainder / calcResult.amount) * 100).toFixed(1)}%
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3 mt-2 text-xs">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span>НДС</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span>УСН</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Мои деньги</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500"></span>Остаток</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Calculator History */}
            {calcHistory.length > 0 && (
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <History className="w-5 h-5 text-indigo-400" /> История расчётов
                  </h3>
                  <button
                    onClick={() => setCalcHistory([])}
                    className="text-xs text-indigo-300/50 hover:text-red-400 transition-colors"
                  >
                    Очистить
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-indigo-300/50 text-xs">
                        <th className="text-left py-2 px-2">Дата</th>
                        <th className="text-right py-2 px-2">Поступление</th>
                        <th className="text-right py-2 px-2">НДС</th>
                        <th className="text-right py-2 px-2">УСН</th>
                        <th className="text-right py-2 px-2">Мои</th>
                        <th className="text-right py-2 px-2">Остаток</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calcHistory.map(item => (
                        <tr key={item.id} className="border-t border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-2 px-2 text-indigo-300/60 text-xs">{item.date}</td>
                          <td className="py-2 px-2 text-right text-blue-400 font-medium">{formatCurrency(item.amount)}</td>
                          <td className="py-2 px-2 text-right text-red-400">{formatCurrency(item.nds)}</td>
                          <td className="py-2 px-2 text-right text-amber-400">{formatCurrency(item.urn)}</td>
                          <td className="py-2 px-2 text-right text-emerald-400">{formatCurrency(item.myMoney)}</td>
                          <td className="py-2 px-2 text-right text-white font-bold">{formatCurrency(item.final)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ==================== DASHBOARD TAB ==================== */}
        {activeTab === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <SummaryCard icon={<ArrowDownCircle className="w-5 h-5" />} label="Поступления" value={formatCurrency(totalIncome)} color="text-emerald-400" bgColor="bg-emerald-500/10" borderColor="border-emerald-500/20" />
              <SummaryCard icon={<ArrowUpCircle className="w-5 h-5" />} label="Всего платежей" value={formatCurrency(totalPayments)} color="text-red-400" bgColor="bg-red-500/10" borderColor="border-red-500/20" />
              <SummaryCard icon={<CheckCircle2 className="w-5 h-5" />} label="Оплачено" value={formatCurrency(totalPaid)} color="text-blue-400" bgColor="bg-blue-500/10" borderColor="border-blue-500/20" />
              <SummaryCard icon={<Wallet className="w-5 h-5" />} label="Остаток" value={formatCurrency(remaining)} color={remaining >= 0 ? 'text-emerald-400' : 'text-red-400'} bgColor={remaining >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10'} borderColor={remaining >= 0 ? 'border-emerald-500/20' : 'border-red-500/20'} />
            </div>

            {/* Progress Bar */}
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-indigo-200">Распределение средств</span>
                <span className="text-sm font-medium text-white">{distributionPercent.toFixed(1)}%</span>
              </div>
              <div className="progress-bar-bg h-4 relative">
                <div className="progress-bar-fill bg-gradient-to-r from-indigo-500 to-purple-500" style={{ width: `${paidPercent}%` }} />
                <div className="progress-bar-fill absolute top-0 left-0 bg-gradient-to-r from-red-500/40 to-orange-500/40" style={{ width: `${distributionPercent}%` }} />
              </div>
              <div className="flex items-center gap-4 mt-3 text-xs text-indigo-300/70">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"></span>Оплачено</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500/40"></span>Запланировано</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-white/20"></span>Свободно</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart */}
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Target className="w-5 h-5 text-indigo-400" /> Распределение по категориям
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value">
                        {chartData.map((entry, index) => (<Cell key={index} fill={entry.color} />))}
                      </Pie>
                      <Tooltip contentStyle={{ background: 'rgba(30, 27, 75, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} formatter={(value: number) => formatCurrency(value)} />
                    </RePieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-4">
                  {chartData.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className="w-3 h-3 rounded-full" style={{ background: item.color }}></span>
                      <span className="text-indigo-200/70 truncate">{item.name}</span>
                      <span className="text-white ml-auto font-medium">{formatCurrency(item.value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Agent Log */}
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" /> Лог агента
                </h3>
                <div className="h-80 overflow-y-auto scrollbar-thin space-y-1">
                  {agentLog.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-indigo-300/40">
                      <Calculator className="w-12 h-12 mb-3" />
                      <p>Нажмите "Запустить агента"</p>
                      <p className="text-xs mt-1">для автоматического расчёта</p>
                    </div>
                  ) : (
                    agentLog.map((log, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                        className={`text-sm font-mono py-1 px-2 rounded ${
                          log.startsWith('✅') ? 'text-emerald-300 bg-emerald-500/5' :
                          log.startsWith('❌') ? 'text-red-300 bg-red-500/5' :
                          log.startsWith('🤖') || log.startsWith('📋') ? 'text-indigo-300' :
                          log.startsWith('💰') ? 'text-yellow-300 bg-yellow-500/5' :
                          log.startsWith('🏁') ? 'text-purple-300 font-bold' :
                          'text-indigo-200/60'
                        }`}
                      >{log}</motion.div>
                    ))
                  )}
                  {agentRunning && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-indigo-400 animate-pulse-glow text-sm font-mono py-1">
                      ▊ Обработка...
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Priority Stats */}
              <div className="glass-card p-6 lg:col-span-2">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <TrendingDown className="w-5 h-5 text-red-400" /> Платежи по приоритету
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(['high', 'medium', 'low'] as const).map(priority => {
                    const config = PRIORITY_CONFIG[priority];
                    const priorityPayments = payments.filter(p => p.priority === priority);
                    const total = priorityPayments.reduce((s, p) => s + p.amount, 0);
                    const paid = priorityPayments.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
                    return (
                      <div key={priority} className="glass-card-light p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="w-3 h-3 rounded-full" style={{ background: config.color }}></span>
                          <span className="text-sm font-medium" style={{ color: config.color }}>{config.label}</span>
                        </div>
                        <div className="text-xl font-bold text-white">{formatCurrency(total)}</div>
                        <div className="text-xs text-indigo-300/60 mt-1">{priorityPayments.length} платежей • Оплачено: {formatCurrency(paid)}</div>
                        <div className="progress-bar-bg h-2 mt-3">
                          <div className="progress-bar-fill" style={{ width: total > 0 ? `${(paid / total) * 100}%` : '0%', background: config.color }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================== PAYMENTS TAB ==================== */}
        {activeTab === 'payments' && (
          <motion.div key="payments" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Список платежей</h3>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setShowAddPayment(true)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-sm font-medium flex items-center gap-2">
                <Plus className="w-4 h-4" /> Добавить
              </motion.button>
            </div>

            <AnimatePresence>
              {showAddPayment && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="glass-card p-5 mb-4 overflow-hidden">
                  <h4 className="font-medium mb-4 flex items-center gap-2"><Plus className="w-4 h-4 text-indigo-400" /> Новый платёж</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input type="text" placeholder="Название платежа" value={newPayment.name} onChange={e => setNewPayment(p => ({ ...p, name: e.target.value }))}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-indigo-300/40 focus:outline-none focus:border-indigo-500/50" />
                    <input type="number" placeholder="Сумма" value={newPayment.amount} onChange={e => setNewPayment(p => ({ ...p, amount: e.target.value }))}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-indigo-300/40 focus:outline-none focus:border-indigo-500/50" />
                    <select value={newPayment.category} onChange={e => setNewPayment(p => ({ ...p, category: e.target.value }))}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500/50">
                      {CATEGORIES.map(c => (<option key={c.value} value={c.value} className="bg-slate-800">{c.label}</option>))}
                    </select>
                    <select value={newPayment.priority} onChange={e => setNewPayment(p => ({ ...p, priority: e.target.value as Payment['priority'] }))}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500/50">
                      <option value="high" className="bg-slate-800">🔴 Высокий приоритет</option>
                      <option value="medium" className="bg-slate-800">🟡 Средний приоритет</option>
                      <option value="low" className="bg-slate-800">🟢 Низкий приоритет</option>
                    </select>
                    <input type="date" value={newPayment.dueDate} onChange={e => setNewPayment(p => ({ ...p, dueDate: e.target.value }))}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500/50" />
                    <label className="flex items-center gap-2 text-sm text-indigo-200 cursor-pointer">
                      <input type="checkbox" checked={newPayment.recurring} onChange={e => setNewPayment(p => ({ ...p, recurring: e.target.checked }))} className="w-4 h-4 rounded accent-indigo-500" />
                      Повторяющийся
                    </label>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button onClick={addPayment} className="px-4 py-2 rounded-xl bg-indigo-500 text-sm font-medium hover:bg-indigo-600 transition-colors">Сохранить</button>
                    <button onClick={() => setShowAddPayment(false)} className="px-4 py-2 rounded-xl bg-white/5 text-sm text-indigo-200 hover:bg-white/10 transition-colors">Отмена</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-3">
              {payments.sort((a, b) => {
                const priorityOrder = { high: 0, medium: 1, low: 2 };
                return priorityOrder[a.priority] - priorityOrder[b.priority];
              }).map((payment, index) => (
                <motion.div key={payment.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                  className={`glass-card-light p-4 flex items-center gap-4 ${
                    payment.status === 'paid' ? 'border-l-4 border-l-emerald-500' :
                    payment.status === 'insufficient' ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-indigo-500/30'
                  }`}>
                  <div className="flex-shrink-0">
                    {payment.status === 'paid' ? <CheckCircle2 className="w-8 h-8 text-emerald-400" /> :
                     payment.status === 'insufficient' ? <AlertCircle className="w-8 h-8 text-red-400" /> :
                     <Clock className="w-8 h-8 text-indigo-400/50" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white truncate">{payment.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: PRIORITY_CONFIG[payment.priority].bgColor, color: PRIORITY_CONFIG[payment.priority].color }}>
                        {PRIORITY_CONFIG[payment.priority].label}
                      </span>
                      {payment.recurring && <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300">🔄</span>}
                    </div>
                    <div className="text-xs text-indigo-300/50 mt-1">
                      {CATEGORIES.find(c => c.value === payment.category)?.label} • Срок: {payment.dueDate}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-white">{formatCurrency(payment.amount)}</div>
                    <div className={`text-xs ${payment.status === 'paid' ? 'text-emerald-400' : payment.status === 'insufficient' ? 'text-red-400' : 'text-indigo-300/50'}`}>
                      {payment.status === 'paid' ? 'Оплачен' : payment.status === 'insufficient' ? 'Недостаточно' : 'Ожидает'}
                    </div>
                  </div>
                  <button onClick={() => deletePayment(payment.id)} className="p-2 rounded-lg hover:bg-red-500/10 text-red-400/50 hover:text-red-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ==================== INCOME TAB ==================== */}
        {activeTab === 'income' && (
          <motion.div key="income" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Источники дохода</h3>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setShowAddIncome(true)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-sm font-medium flex items-center gap-2">
                <Plus className="w-4 h-4" /> Добавить доход
              </motion.button>
            </div>

            <AnimatePresence>
              {showAddIncome && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="glass-card p-5 mb-4 overflow-hidden">
                  <h4 className="font-medium mb-4 flex items-center gap-2"><Banknote className="w-4 h-4 text-emerald-400" /> Новый доход</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input type="text" placeholder="Источник" value={newIncome.source} onChange={e => setNewIncome(i => ({ ...i, source: e.target.value }))}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-indigo-300/40 focus:outline-none focus:border-emerald-500/50" />
                    <input type="number" placeholder="Сумма" value={newIncome.amount} onChange={e => setNewIncome(i => ({ ...i, amount: e.target.value }))}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-indigo-300/40 focus:outline-none focus:border-emerald-500/50" />
                    <input type="date" value={newIncome.date} onChange={e => setNewIncome(i => ({ ...i, date: e.target.value }))}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-emerald-500/50" />
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button onClick={addIncome} className="px-4 py-2 rounded-xl bg-emerald-500 text-sm font-medium hover:bg-emerald-600 transition-colors">Сохранить</button>
                    <button onClick={() => setShowAddIncome(false)} className="px-4 py-2 rounded-xl bg-white/5 text-sm text-indigo-200 hover:bg-white/10 transition-colors">Отмена</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-3">
              {incomes.map((income, index) => (
                <motion.div key={income.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                  className="glass-card-light p-4 flex items-center gap-4 border-l-4 border-l-emerald-500">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-white">{income.source}</div>
                    <div className="text-xs text-indigo-300/50">{income.date}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-emerald-400">+{formatCurrency(income.amount)}</div>
                  </div>
                  <button onClick={() => deleteIncome(income.id)} className="p-2 rounded-lg hover:bg-red-500/10 text-red-400/50 hover:text-red-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </div>

            <div className="glass-card p-5 mt-6">
              <div className="flex items-center justify-between">
                <span className="text-indigo-200">Общий доход:</span>
                <span className="text-2xl font-bold text-emerald-400">{formatCurrency(totalIncome)}</span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-indigo-200">После всех платежей:</span>
                <span className={`text-xl font-bold ${remainingAfterAll >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{formatCurrency(remainingAfterAll)}</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================== HISTORY TAB ==================== */}
        {activeTab === 'history' && (
          <motion.div key="history" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            <h3 className="text-lg font-semibold mb-4">История операций</h3>
            {transactions.length === 0 ? (
              <div className="glass-card p-12 text-center">
                <History className="w-12 h-12 text-indigo-300/30 mx-auto mb-3" />
                <p className="text-indigo-300/50">Нет операций</p>
                <p className="text-sm text-indigo-300/30 mt-1">Запустите агента для автоматического распределения</p>
              </div>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx, index) => (
                  <motion.div key={tx.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}
                    className="glass-card-light p-3 flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tx.type === 'income' ? 'bg-emerald-500/15' : 'bg-red-500/15'}`}>
                      {tx.type === 'income' ? <TrendingUp className="w-4 h-4 text-emerald-400" /> : <TrendingDown className="w-4 h-4 text-red-400" />}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-white">{tx.description}</div>
                      <div className="text-xs text-indigo-300/50">{tx.date}</div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-bold ${tx.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </div>
                      <div className="text-xs text-indigo-300/50">Баланс: {formatCurrency(tx.balance)}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Helper Components
function StepRow({ step, icon, label, value, valueColor, description, highlight }: {
  step: number; icon: React.ReactNode; label: string; value: string; valueColor: string; description: string; highlight?: boolean;
}) {
  return (
    <div className={`flex items-start gap-3 ${highlight ? 'glass-card-light p-4 rounded-xl border border-indigo-500/20' : ''}`}>
      <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold ${
          highlight ? 'bg-indigo-500/20 text-indigo-300' : 'bg-white/5 text-indigo-300/60'
        }`}>{step}</span>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className={`font-medium ${highlight ? 'text-white' : 'text-indigo-200'}`}>{label}</span>
          <span className={`font-bold text-lg ${valueColor}`}>{value}</span>
        </div>
        <p className="text-xs text-indigo-300/40 mt-0.5 font-mono">{description}</p>
      </div>
    </div>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-2 ml-9">
      <div className="w-px h-4 bg-white/10"></div>
      <ArrowRight className="w-3 h-3 text-indigo-300/20" />
    </div>
  );
}

function SummaryRow({ label, value, color, bold, large }: {
  label: string; value: string; color: string; bold?: boolean; large?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm ${bold ? 'text-white font-medium' : 'text-indigo-200/70'}`}>{label}</span>
      <span className={`${large ? 'text-xl' : 'text-sm'} font-bold ${color}`}>{value}</span>
    </div>
  );
}

function SummaryCard({ icon, label, value, color, bgColor, borderColor }: {
  icon: React.ReactNode; label: string; value: string; color: string; bgColor: string; borderColor: string;
}) {
  return (
    <motion.div whileHover={{ scale: 1.02, y: -2 }} className={`glass-card p-4 border ${borderColor}`}>
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl ${bgColor} flex items-center justify-center ${color}`}>{icon}</div>
        <div>
          <div className="text-xs text-indigo-300/60">{label}</div>
          <div className={`text-lg font-bold ${color}`}>{value}</div>
        </div>
      </div>
    </motion.div>
  );
}
