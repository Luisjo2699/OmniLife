import React, { useState, useMemo } from 'react';
import { FinanceData, Transaction, CurrencyType, CategoryType } from '../types';

interface FinanceDashboardProps {
  data: FinanceData;
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => Promise<void>;
  onEditTransaction: (id: string, updatedTx: Partial<Transaction>) => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
}

export const FinanceDashboard: React.FC<FinanceDashboardProps> = ({
  data,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const [showTxModal, setShowTxModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  // Spending Trend Chart Filter: 'week' | 'month'
  const [trendViewMode, setTrendViewMode] = useState<'week' | 'month'>('week');

  // Transaction Filter State: Month, Specific Date & Category
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>('ALL');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');

  // Form State for Transaction
  const [txMerchant, setTxMerchant] = useState('');
  const [txCategory, setTxCategory] = useState<CategoryType>('Food');
  const [txAmount, setTxAmount] = useState<number | ''>('');
  const [txCurrency, setTxCurrency] = useState<CurrencyType>('USDT');
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txDate, setTxDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenAddTx = () => {
    setEditingTx(null);
    setTxMerchant('');
    setTxCategory('Food');
    setTxAmount('');
    setTxCurrency('USDT');
    setTxType('expense');
    setTxDate(new Date().toISOString().split('T')[0]);
    setShowTxModal(true);
  };

  const handleOpenEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxMerchant(tx.merchant);
    setTxCategory(tx.category);
    setTxAmount(Math.abs(tx.amount));
    setTxCurrency(tx.currency);
    setTxType(tx.type || (tx.amount < 0 ? 'expense' : 'income'));

    if (tx.date) {
      const parsed = new Date(tx.date);
      if (!isNaN(parsed.getTime())) {
        setTxDate(parsed.toISOString().split('T')[0]);
      } else {
        setTxDate(new Date().toISOString().split('T')[0]);
      }
    } else {
      setTxDate(new Date().toISOString().split('T')[0]);
    }
    setShowTxModal(true);
  };

  const getCategoryIcon = (cat: CategoryType) => {
    switch (cat) {
      case 'Food':
        return 'restaurant';
      case 'Shopping':
        return 'shopping_bag';
      case 'Services':
        return 'receipt_long';
      case 'Transport':
        return 'directions_car';
      case 'Housing':
        return 'home';
      case 'Salary':
        return 'payments';
      case 'Debt collection':
        return 'account_balance_wallet';
      default:
        return 'credit_card';
    }
  };

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txMerchant || !txAmount) return;

    setIsSubmitting(true);
    const amt = txType === 'expense' ? -Math.abs(Number(txAmount)) : Math.abs(Number(txAmount));

    const dateFormatted = txDate
      ? (() => {
          const parts = txDate.split('-');
          if (parts.length === 3) {
            const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
            return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          }
          return txDate;
        })()
      : new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    if (editingTx) {
      await onEditTransaction(editingTx.id, {
        category: txCategory,
        icon: getCategoryIcon(txCategory),
        merchant: txMerchant,
        currency: txCurrency,
        amount: amt,
        type: txType,
        date: dateFormatted,
      });
    } else {
      await onAddTransaction({
        category: txCategory,
        icon: getCategoryIcon(txCategory),
        merchant: txMerchant,
        date: dateFormatted,
        currency: txCurrency,
        amount: amt,
        type: txType,
      });
    }

    setIsSubmitting(false);
    setShowTxModal(false);
    setEditingTx(null);
    setTxMerchant('');
    setTxAmount('');
  };

  // Dynamic Chart Calculations based on actual transactions
  const computedSpendingTrends = useMemo(() => {
    const txs = data.transactions || [];
    const expenses = txs.filter((t) => t.amount < 0 || t.type === 'expense');

    if (trendViewMode === 'week') {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const trendMap: Record<string, number> = {
        Mon: 0,
        Tue: 0,
        Wed: 0,
        Thu: 0,
        Fri: 0,
        Sat: 0,
        Sun: 0,
      };

      expenses.forEach((tx) => {
        const amt = Math.abs(tx.amount);
        // Simple day matching or default distribution
        const dt = new Date(tx.date);
        const dayName = isNaN(dt.getTime())
          ? 'Wed'
          : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()];
        if (trendMap[dayName] !== undefined) {
          trendMap[dayName] += amt;
        } else {
          trendMap['Wed'] += amt;
        }
      });

      const result = days.map((day) => ({
        label: day,
        amount: Math.round(trendMap[day] || 0),
      }));

      // If no expenses calculated yet, fall back to initial provided trends or default zeroes
      const hasSomeValue = result.some((r) => r.amount > 0);
      return hasSomeValue ? result : (data.weeklySpendingTrends && data.weeklySpendingTrends.length > 0 ? data.weeklySpendingTrends : result);
    } else {
      const months = ['Aug', 'Sep', 'Oct', 'Nov'];
      const monthMap: Record<string, number> = { Aug: 0, Sep: 0, Oct: 0, Nov: 0 };

      expenses.forEach((tx) => {
        const amt = Math.abs(tx.amount);
        if (tx.date.includes('Oct')) monthMap['Oct'] += amt;
        else if (tx.date.includes('Sep')) monthMap['Sep'] += amt;
        else if (tx.date.includes('Aug')) monthMap['Aug'] += amt;
        else monthMap['Oct'] += amt;
      });

      const result = months.map((m) => ({
        label: m,
        amount: Math.round(monthMap[m] || 0),
      }));

      const hasSomeValue = result.some((r) => r.amount > 0);
      return hasSomeValue ? result : (data.monthlySpendingTrends && data.monthlySpendingTrends.length > 0 ? data.monthlySpendingTrends : result);
    }
  }, [data.transactions, data.weeklySpendingTrends, data.monthlySpendingTrends, trendViewMode]);

  const maxTrendAmount = useMemo(() => {
    return computedSpendingTrends.length > 0
      ? Math.max(...computedSpendingTrends.map((t) => t.amount), 1)
      : 1;
  }, [computedSpendingTrends]);

  const computedCategoryBreakdown = useMemo(() => {
    const txs = data.transactions || [];
    const expenses = txs.filter((t) => t.amount < 0 || t.type === 'expense');

    if (expenses.length === 0) {
      return data.categoryBreakdown || [];
    }

    const catTotals: Record<CategoryType, number> = {
      Food: 0,
      Shopping: 0,
      Services: 0,
      Transport: 0,
      Housing: 0,
      Salary: 0,
      'Debt collection': 0,
      Others: 0,
    };

    let grandTotal = 0;
    expenses.forEach((tx) => {
      const amt = Math.abs(tx.amount);
      const cat = tx.category || 'Others';
      catTotals[cat] = (catTotals[cat] || 0) + amt;
      grandTotal += amt;
    });

    if (grandTotal === 0) return data.categoryBreakdown || [];

    const colors: Record<CategoryType, string> = {
      Food: '#ef4444',
      Shopping: '#3b82f6',
      Services: '#8b5cf6',
      Transport: '#f59e0b',
      Housing: '#06b6d4',
      Salary: '#10b981',
      'Debt collection': '#059669',
      Others: '#6b7280',
    };

    return (Object.keys(catTotals) as CategoryType[])
      .filter((cat) => catTotals[cat] > 0)
      .map((cat) => ({
        category: cat,
        amount: Math.round(catTotals[cat]),
        percentage: Math.round((catTotals[cat] / grandTotal) * 100),
        color: colors[cat] || '#6b7280',
      }));
  }, [data.transactions, data.categoryBreakdown]);

  // Filter Transactions by month, category, and specific date
  const filteredTransactions = (data.transactions || []).filter((tx) => {
    const matchesCat =
      selectedCategoryFilter === 'ALL' || tx.category === selectedCategoryFilter;
    const matchesMonth =
      selectedMonthFilter === 'ALL' || (tx.date && tx.date.includes(selectedMonthFilter));

    let matchesSpecificDate = true;
    if (selectedDateFilter) {
      const parts = selectedDateFilter.split('-');
      if (parts.length === 3) {
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const monthShort = d.toLocaleDateString('en-US', { month: 'short' });
        const dayNum = d.getDate();
        const yearNum = d.getFullYear();
        const formattedStr = `${monthShort} ${dayNum}, ${yearNum}`;
        const shortStr = `${monthShort} ${dayNum}`;
        matchesSpecificDate =
          tx.date.includes(selectedDateFilter) ||
          tx.date.includes(formattedStr) ||
          tx.date.includes(shortStr);
      } else {
        matchesSpecificDate = tx.date.includes(selectedDateFilter);
      }
    }

    return matchesCat && matchesMonth && matchesSpecificDate;
  });

  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto">
      {/* Top Banner & Action */}
      <div className="bg-surface-container-low p-5 md:p-6 rounded-3xl border border-outline-variant/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-secondary text-2xl">
              account_balance_wallet
            </span>
            <h2 className="text-xl font-black text-primary tracking-tight">
              Multi-Currency Financial Hub
            </h2>
          </div>
          <p className="text-xs md:text-sm text-on-surface-variant font-medium">
            Manage your assets in USDT, Bolívares (Bs), Cash USD, track income and expenses.
          </p>
        </div>

        <button
          onClick={handleOpenAddTx}
          className="px-5 py-3 rounded-2xl bg-primary text-on-primary font-bold text-sm hover:bg-primary/90 transition-all shadow-xs flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          + New Transaction
        </button>
      </div>

      {/* 3 Main Currency Cards + Monthly Expenses Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Monthly Expenses */}
        <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-on-surface-variant">
            <span className="text-xs font-bold uppercase tracking-wider">Monthly Expenses</span>
            <span className="material-symbols-outlined text-rose-500">trending_down</span>
          </div>
          <div className="text-2xl font-black text-primary">
            ${(data.monthlyExpensesUSD || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">arrow_downward</span>
            {data.monthlyExpenseChangePercent || 0}% vs last month
          </p>
        </div>

        {/* Card 2: Balance in Bs */}
        <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-on-surface-variant">
            <span className="text-xs font-bold uppercase tracking-wider">Balance in Bolívares</span>
            <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
              (data.balanceBs || 0) < 0 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
            }`}>
              Bs
            </span>
          </div>
          <div className={`text-2xl font-black ${
            (data.balanceBs || 0) < 0 ? 'text-rose-600' : 'text-primary'
          }`}>
            Bs. {(data.balanceBs || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-on-surface-variant flex items-center gap-1">
            {(data.balanceBs || 0) < 0 ? (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">warning</span> Negative Balance
              </span>
            ) : (
              'Liquid funds in local currency'
            )}
          </p>
        </div>

        {/* Card 3: Balance in USDT */}
        <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-on-surface-variant">
            <span className="text-xs font-bold uppercase tracking-wider">Crypto Balance (USDT)</span>
            <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
              (data.balanceUSDT || 0) < 0 ? 'bg-rose-100 text-rose-800' : 'bg-teal-100 text-teal-800'
            }`}>
              USDT
            </span>
          </div>
          <div className={`text-2xl font-black ${
            (data.balanceUSDT || 0) < 0 ? 'text-rose-600' : 'text-primary'
          }`}>
            {(data.balanceUSDT || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT
          </div>
          <p className="text-xs text-on-surface-variant">
            {(data.balanceUSDT || 0) < 0 ? (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">warning</span> Negative Balance
              </span>
            ) : (
              'Digital dollar assets'
            )}
          </p>
        </div>

        {/* Card 4: Cash USD */}
        <div className="bg-surface-container-lowest p-5 rounded-3xl border border-outline-variant/20 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-on-surface-variant">
            <span className="text-xs font-bold uppercase tracking-wider">Cash on Hand</span>
            <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
              (data.cashOnHandUSD || 0) < 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
            }`}>
              CASH
            </span>
          </div>
          <div className={`text-2xl font-black ${
            (data.cashOnHandUSD || 0) < 0 ? 'text-rose-600' : 'text-primary'
          }`}>
            ${(data.cashOnHandUSD || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-on-surface-variant">
            {(data.cashOnHandUSD || 0) < 0 ? (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">warning</span> Negative Balance
              </span>
            ) : (
              'Physical cash reserves'
            )}
          </p>
        </div>
      </div>

      {/* Analytics Grid: Spending Trends Bar Chart & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Spending Trends Chart (7 cols) */}
        <div className="lg:col-span-7 bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-outline-variant/20">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary">analytics</span>
                  Spending Analytics Trend
                </h3>
                {trendViewMode === 'week' && (
                  <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                    <span className="material-symbols-outlined text-xs">calendar_month</span>
                    Current Week
                  </span>
                )}
              </div>
              <p className="text-xs text-on-surface-variant">
                Visualization of outflow volume over time
              </p>
            </div>

            <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl border border-outline-variant/20 self-start sm:self-auto">
              <button
                onClick={() => setTrendViewMode('week')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  trendViewMode === 'week'
                    ? 'bg-secondary text-on-secondary shadow-2xs'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                Weekly
              </button>
              <button
                onClick={() => setTrendViewMode('month')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  trendViewMode === 'month'
                    ? 'bg-secondary text-on-secondary shadow-2xs'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          {/* Bar Chart Bars Container */}
          {computedSpendingTrends.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center p-6 bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
              <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                bar_chart
              </span>
              <p className="text-sm font-bold text-primary">No spending trend data recorded yet.</p>
              <p className="text-xs text-on-surface-variant">
                Log a transaction to generate real-time financial charts.
              </p>
            </div>
          ) : (
            <div className="h-56 pt-6 flex items-end justify-between gap-2 px-2">
              {computedSpendingTrends.map((trend, idx) => {
                const heightPercent = Math.max(12, Math.round((trend.amount / maxTrendAmount) * 100));
                const todayDayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
                const isCurrent = trendViewMode === 'week' && (trend.label === todayDayName || trend.label === 'Wed');

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                    {isCurrent && (
                      <span className="text-[9px] font-black uppercase text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-300 mb-1">
                        Current Day
                      </span>
                    )}
                    <span className="text-[10px] font-bold text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                      ${trend.amount}
                    </span>
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 relative ${
                        isCurrent
                          ? 'bg-emerald-500 hover:bg-emerald-600 ring-2 ring-emerald-400/60 shadow-xs'
                          : 'bg-secondary/80 group-hover:bg-secondary'
                      }`}
                    ></div>
                    <span className={`text-xs font-bold mt-2 ${isCurrent ? 'text-emerald-700 font-extrabold underline decoration-emerald-500 decoration-2' : 'text-primary'}`}>
                      {trend.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Category Distribution Breakdown (5 cols) */}
        <div className="lg:col-span-5 bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
          <div className="pb-2 border-b border-outline-variant/20">
            <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">pie_chart</span>
              Expense Categories
            </h3>
            <p className="text-xs text-on-surface-variant">Distribution by category</p>
          </div>

          {computedCategoryBreakdown.length === 0 ? (
            <div className="p-6 text-center bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
              <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                donut_small
              </span>
              <p className="text-sm font-bold text-primary">No category breakdown available.</p>
              <p className="text-xs text-on-surface-variant">
                Expense distribution will appear as you record transactions.
              </p>
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {computedCategoryBreakdown.map((catItem, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between items-center text-xs font-extrabold">
                    <span className="text-primary flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: catItem.color }}
                      ></span>
                      {catItem.category}
                    </span>
                    <span className="text-on-surface-variant">
                      ${catItem.amount} ({catItem.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
                    <div
                      style={{
                        width: `${catItem.percentage}%`,
                        backgroundColor: catItem.color,
                      }}
                      className="h-full rounded-full transition-all duration-500"
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transactions History Feed */}
      <div className="bg-surface-container-lowest p-5 md:p-6 rounded-3xl border border-outline-variant/20 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
          <div>
            <h3 className="text-base font-black text-primary flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">receipt_long</span>
              Transaction Log & Records
            </h3>
            <p className="text-xs text-on-surface-variant">
              {filteredTransactions.length} transaction(s) shown of {(data.transactions || []).length} total
            </p>
          </div>

          {/* Transaction Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="bg-surface border border-outline-variant/40 rounded-xl px-3 py-1.5 text-xs font-bold outline-none cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              <option value="Food">Food & Groceries</option>
              <option value="Shopping">Shopping & Tech</option>
              <option value="Services">Services & Utilities</option>
              <option value="Transport">Transport & Fuel</option>
              <option value="Housing">Housing & Rent</option>
              <option value="Salary">Salary (Sueldo / Salario)</option>
              <option value="Debt collection">Debt collection (Cobro de deuda)</option>
              <option value="Others">Others</option>
            </select>

            <select
              value={selectedMonthFilter}
              onChange={(e) => setSelectedMonthFilter(e.target.value)}
              className="bg-surface border border-outline-variant/40 rounded-xl px-3 py-1.5 text-xs font-bold outline-none cursor-pointer"
            >
              <option value="ALL">All Months</option>
              <option value="Jul">July 2026</option>
              <option value="Oct">October 2026</option>
              <option value="Sep">September 2026</option>
              <option value="Aug">August 2026</option>
            </select>

            {/* Filter by exact date */}
            <div className="flex items-center gap-1 bg-surface border border-outline-variant/40 rounded-xl px-2.5 py-1">
              <span className="material-symbols-outlined text-xs text-secondary font-bold">event</span>
              <input
                type="date"
                value={selectedDateFilter}
                onChange={(e) => setSelectedDateFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-primary outline-none cursor-pointer"
                title="Filter by specific day"
              />
              {selectedDateFilter && (
                <button
                  onClick={() => setSelectedDateFilter('')}
                  className="text-xs font-bold text-rose-600 hover:text-rose-800 px-1 cursor-pointer"
                  title="Clear date filter"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/40 space-y-2">
            <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
              history
            </span>
            <p className="text-sm font-bold text-primary">No transactions recorded yet.</p>
            <p className="text-xs text-on-surface-variant">
              Click "+ New Transaction" above to log your first income or expense item.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/15">
            {filteredTransactions.map((tx) => {
              const isIncome = tx.type === 'income' || tx.amount > 0;
              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex items-center justify-between gap-3 hover:bg-surface-container-low/50 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2.5 rounded-2xl ${
                        isIncome ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      <span className="material-symbols-outlined">{getCategoryIcon(tx.category)}</span>
                    </div>
                    <div>
                      <h4 className="text-xs md:text-sm font-extrabold text-primary">
                        {tx.merchant}
                      </h4>
                      <p className="text-[11px] text-on-surface-variant flex items-center gap-2">
                        <span>{tx.category}</span>
                        <span>•</span>
                        <span>{tx.date}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div
                        className={`text-sm font-black ${
                          isIncome ? 'text-emerald-600' : 'text-primary'
                        }`}
                      >
                        {isIncome ? '+' : ''}
                        {tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} {tx.currency}
                      </div>
                      <span className="text-[10px] font-bold text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
                        {tx.currency}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditTx(tx)}
                        className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                        title="Edit transaction"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                      </button>
                      <button
                        onClick={() => onDeleteTransaction(tx.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete transaction"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transaction Modal (Add/Edit) */}
      {showTxModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest p-6 rounded-3xl max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
              <h3 className="font-extrabold text-base text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">credit_card</span>
                {editingTx ? 'Edit Transaction' : 'Record New Transaction'}
              </h3>
              <button
                onClick={() => setShowTxModal(false)}
                className="text-on-surface-variant hover:text-primary font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleTxSubmit} className="space-y-4">
              {/* Type selector (Expense vs Income) */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-surface-container rounded-2xl border border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => {
                    setTxType('expense');
                    if (txCategory === 'Salary' || txCategory === 'Debt collection') {
                      setTxCategory('Food');
                    }
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    txType === 'expense'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  Expense (-)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTxType('income');
                    if (txCategory !== 'Salary' && txCategory !== 'Debt collection') {
                      setTxCategory('Salary');
                    }
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    txType === 'income'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  Income (+)
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Merchant / Source Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Supermarket, Salary, Coffee Shop..."
                  value={txMerchant}
                  onChange={(e) => setTxMerchant(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs text-secondary">calendar_today</span>
                  Transaction Date
                </label>
                <input
                  type="date"
                  required
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-bold text-primary cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={txAmount}
                    onChange={(e) =>
                      setTxAmount(e.target.value ? parseFloat(e.target.value) : '')
                    }
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-secondary/50 outline-none font-bold text-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Currency
                  </label>
                  <select
                    value={txCurrency}
                    onChange={(e) => setTxCurrency(e.target.value as CurrencyType)}
                    className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-secondary/50 outline-none cursor-pointer"
                  >
                    <option value="USDT">USDT (Crypto)</option>
                    <option value="Bs">Bs (Bolívares)</option>
                    <option value="CASH">CASH (USD)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1">
                  Category
                </label>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value as CategoryType)}
                  className="w-full bg-surface border border-outline-variant/40 rounded-xl px-3.5 py-2 text-sm font-bold focus:ring-2 focus:ring-secondary/50 outline-none cursor-pointer"
                >
                  {txType === 'income' ? (
                    <>
                      <option value="Salary">Salary (Sueldo / Salario)</option>
                      <option value="Debt collection">Debt collection (Cobro de deuda)</option>
                    </>
                  ) : (
                    <>
                      <option value="Food">Food & Groceries</option>
                      <option value="Shopping">Shopping & Tech</option>
                      <option value="Services">Services & Utilities</option>
                      <option value="Transport">Transport & Fuel</option>
                      <option value="Housing">Housing & Rent</option>
                      <option value="Others">Others</option>
                    </>
                  )}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setShowTxModal(false)}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary/90 shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : editingTx ? 'Save Changes' : 'Add Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
