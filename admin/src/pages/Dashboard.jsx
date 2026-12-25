import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  TrendingUp, ShoppingBag, Users, Package, CheckCircle2, Clock,
  CreditCard, ArrowUpRight, RefreshCw, Activity
} from 'lucide-react';
import { api, resolveMediaUrl } from '../services/api';
import styles from '../styles/adminShared.module.css';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [revenueTrends, setRevenueTrends] = useState([]);
  const [timeRange, setTimeRange] = useState('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [chartLoading, setChartLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError('');
        const [sumRes, revRes] = await Promise.all([
          api.get('/analytics/summary'),
          api.get(`/analytics/revenue?range=${timeRange}`),
        ]);
        setSummary(sumRes.data || {});
        setRevenueTrends(revRes.data || []);
      } catch (err) {
        setError(err.message || 'Failed to load executive overview');
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const handleRangeChange = async (newRange) => {
    setTimeRange(newRange);
    setChartLoading(true);
    try {
      const res = await api.get(`/analytics/revenue?range=${newRange}`);
      setRevenueTrends(res.data || []);
    } catch {
      // keep existing trends on failure
    } finally {
      setChartLoading(false);
    }
  };

  const handleCustomRangeApply = async (e) => {
    e.preventDefault();
    if (!customStart || !customEnd || customStart > customEnd) return;
    setTimeRange('custom');
    setChartLoading(true);
    try {
      const res = await api.get(
        `/analytics/revenue?startDate=${encodeURIComponent(customStart)}&endDate=${encodeURIComponent(customEnd)}`
      );
      setRevenueTrends(res.data || []);
    } catch {
      // keep existing trends on failure
    } finally {
      setChartLoading(false);
    }
  };

  const formatCurrency = (amt) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amt || 0);

  const getOrderStatusBadge = (st) => {
    switch (st) {
      case 'delivered':
      case 'completed': return `${styles.badge} ${styles.badgeSuccess}`;
      case 'shipped':
      case 'confirmed': return `${styles.badge} ${styles.badgeInfo}`;
      case 'cancelled':
      case 'refunded': return `${styles.badge} ${styles.badgeDanger}`;
      default: return `${styles.badge} ${styles.badgeWarning}`;
    }
  };

  if (loading) {
    return <div className={styles.loadingSpinner}>Loading executive dashboard...</div>;
  }

  const recentOrders = summary?.recentOrders || [];
  const recentCustomers = summary?.recentCustomers || [];
  const recentActivity = summary?.recentActivity || [];
  const topBlazers = summary?.topBlazers || [];
  const customerGrowth = summary?.customerGrowth || [];
  const paymentMethods = summary?.paymentMethods || [];

  const orderStatusBreakdown = [
    { label: 'Pending', count: summary?.pendingOrders ?? 0, badge: styles.badgeWarning },
    { label: 'Confirmed', count: summary?.confirmedOrders ?? 0, badge: styles.badgeInfo },
    { label: 'Shipped', count: summary?.shippedOrders ?? 0, badge: styles.badgeInfo },
    { label: 'Delivered', count: summary?.deliveredOrders ?? 0, badge: styles.badgeSuccess },
    { label: 'Cancelled', count: summary?.cancelledOrders ?? 0, badge: styles.badgeDanger },
  ];

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1>Majestic Executive Overview</h1>
          <p className={styles.subtitle}>Real-Time Atelier Operations, Revenue &amp; Inventory Analytics</p>
        </div>
        <div className={styles.headerActions}>
          <Link to="/products" className={styles.btnPrimary}>Manage Catalog</Link>
          <Link to="/orders" className={styles.btnSecondary}>Fulfill Orders</Link>
        </div>
      </div>

      {error && (
        <div className={`${styles.badge} ${styles.badgeDanger}`} style={{ marginBottom: '1rem', display: 'block' }}>
          {error}
        </div>
      )}

      {/* 1. Primary KPI Cards */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Total Revenue</span>
            <TrendingUp size={18} color="#111111" />
          </div>
          <div className={styles.kpiValue}>{formatCurrency(summary?.paidRevenue ?? summary?.totalRevenue)}</div>
          <div className={styles.kpiMeta}>
            Gross Sales: {formatCurrency(summary?.grossSales)} • Refunds: {formatCurrency(summary?.refundedAmount)}
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Total Orders</span>
            <ShoppingBag size={18} color="#555555" />
          </div>
          <div className={styles.kpiValue}>{summary?.totalOrders ?? 0}</div>
          <div className={styles.kpiMeta}>
            {summary?.cancelledOrders ?? 0} cancelled across all channels
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Total Customers</span>
            <Users size={18} color="#555555" />
          </div>
          <div className={styles.kpiValue}>{summary?.totalCustomers ?? 0}</div>
          <div className={styles.kpiMeta}>
            {summary?.newCustomers ?? 0} new (30d) • {summary?.returningCustomers ?? 0} returning
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Total Products</span>
            <Package size={18} color="#555555" />
          </div>
          <div className={styles.kpiValue}>{summary?.totalProducts ?? 0}</div>
          <div className={styles.kpiMeta}>
            {summary?.totalStock ?? 0} units in stock • {summary?.lowStockCount ?? 0} low-stock
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Pending Orders</span>
            <Clock size={18} color="#e5a93c" />
          </div>
          <div className={styles.kpiValue} style={{ color: (summary?.pendingOrders > 0) ? '#b7791f' : 'inherit' }}>
            {summary?.pendingOrders ?? 0}
          </div>
          <div className={styles.kpiMeta}>
            Awaiting confirmation &amp; dispatch
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Completed Orders</span>
            <CheckCircle2 size={18} color="#2ed573" />
          </div>
          <div className={styles.kpiValue} style={{ color: '#1b8a4b' }}>
            {summary?.completedOrders ?? 0}
          </div>
          <div className={styles.kpiMeta}>
            Delivered to patrons
          </div>
        </div>
      </div>

      {/* 2. Revenue Analytics (Daily, Weekly, Monthly, Custom Date Range) */}
      <div className={styles.chartBox} style={{ marginBottom: 'var(--space-4)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ margin: 0 }}>Revenue Analytics</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary, #666666)' }}>
              Paid revenue vs. gross sales (excluding cancelled &amp; refunded orders)
            </span>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { id: '7d', label: '7D Daily' },
              { id: '30d', label: '30D Daily' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
            ].map((rng) => (
              <button
                key={rng.id}
                type="button"
                onClick={() => handleRangeChange(rng.id)}
                className={timeRange === rng.id ? styles.btnPrimary : styles.btnSecondary}
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
              >
                {rng.label}
              </button>
            ))}
            <form onSubmit={handleCustomRangeApply} style={{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="date"
                aria-label="Start date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                style={{ padding: '0.3rem 0.45rem', fontSize: '0.78rem', border: '1px solid #ddd', borderRadius: '4px' }}
              />
              <span style={{ fontSize: '0.75rem', color: '#666' }}>to</span>
              <input
                type="date"
                aria-label="End date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                style={{ padding: '0.3rem 0.45rem', fontSize: '0.78rem', border: '1px solid #ddd', borderRadius: '4px' }}
              />
              <button type="submit" className={timeRange === 'custom' ? styles.btnPrimary : styles.btnSecondary} style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}>
                Apply
              </button>
            </form>
          </div>
        </div>

        {chartLoading ? (
          <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888' }}>
            Updating revenue analytics...
          </div>
        ) : revenueTrends.length > 0 ? (
          <div style={{ height: 300, width: '100%' }}>
            <ResponsiveContainer>
              <AreaChart data={revenueTrends} margin={{ top: 10, right: 24, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEFEF" />
                <XAxis dataKey="date" stroke="#888" fontSize={12} />
                <YAxis stroke="#888" fontSize={12} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`} />
                <Tooltip
                  contentStyle={{ background: '#FFFFFF', border: '1px solid #E5E5E5', color: '#111111', borderRadius: '4px' }}
                  formatter={(val, name) => [formatCurrency(val), name]}
                />
                <Legend />
                <Area type="monotone" dataKey="grossSales" name="Gross Sales" stroke="#888888" fill="#888888" fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="paidRevenue" name="Paid Revenue" stroke="#111111" fill="#111111" fillOpacity={0.18} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className={styles.emptyState}>No revenue transactions recorded for this period.</div>
        )}
      </div>

      {/* 3. Order Trends & Status Breakdown + 4. Customer Analytics */}
      <div className={styles.dashboardTwoColGrid} style={{ marginBottom: 'var(--space-4)' }}>
        {/* Order Analytics */}
        <div className={styles.chartBox}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h3 style={{ margin: 0 }}>Order Trends &amp; Status</h3>
              <span style={{ fontSize: '0.78rem', color: '#666' }}>Orders over selected period and fulfillment status</span>
            </div>
            <Link to="/orders" className={styles.btnSecondary} style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}>
              Orders <ArrowUpRight size={14} style={{ marginLeft: '4px' }} />
            </Link>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {orderStatusBreakdown.map((st) => (
              <span key={st.label} className={`${styles.badge} ${st.badge}`}>
                {st.label}: {st.count}
              </span>
            ))}
          </div>

          {revenueTrends.length > 0 ? (
            <div style={{ height: 220, width: '100%' }}>
              <ResponsiveContainer>
                <BarChart data={revenueTrends} margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEFEF" />
                  <XAxis dataKey="date" stroke="#888" fontSize={11} />
                  <YAxis stroke="#888" fontSize={11} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="ordersCount" name="Orders" fill="#111111" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className={styles.emptyState}>No order trend data recorded for this period.</div>
          )}
        </div>

        {/* Customer Analytics */}
        <div className={styles.chartBox}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h3 style={{ margin: 0 }}>Customer Analytics</h3>
              <span style={{ fontSize: '0.78rem', color: '#666' }}>
                Total: {summary?.totalCustomers ?? 0} • New (30d): {summary?.newCustomers ?? 0} • Returning: {summary?.returningCustomers ?? 0}
              </span>
            </div>
            <Link to="/customers" className={styles.btnSecondary} style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}>
              Customers <ArrowUpRight size={14} style={{ marginLeft: '4px' }} />
            </Link>
          </div>

          {customerGrowth.length > 0 ? (
            <div style={{ height: 252, width: '100%' }}>
              <ResponsiveContainer>
                <BarChart data={customerGrowth} margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEFEF" />
                  <XAxis dataKey="month" stroke="#888" fontSize={11} />
                  <YAxis stroke="#888" fontSize={11} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="newCustomers" name="New Patrons" fill="#4A5568" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className={styles.emptyState}>No customer registration growth data recorded yet.</div>
          )}
        </div>
      </div>

      {/* 5. Payment Analytics & 6. Product Analytics */}
      <div className={styles.dashboardTwoColGrid} style={{ marginBottom: 'var(--space-4)' }}>
        {/* Payment Analytics */}
        <div className={styles.chartBox}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CreditCard size={18} />
              <h3 style={{ margin: 0 }}>Payment Analytics</h3>
            </div>
            <Link to="/payments" className={styles.btnSecondary} style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}>
              Payments <ArrowUpRight size={14} style={{ marginLeft: '4px' }} />
            </Link>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <span className={`${styles.badge} ${styles.badgeSuccess}`}>Successful: {summary?.successfulPayments ?? 0}</span>
            <span className={`${styles.badge} ${styles.badgeWarning}`}>Pending: {summary?.pendingPayments ?? 0}</span>
            <span className={`${styles.badge} ${styles.badgeDanger}`}>Failed: {summary?.failedPayments ?? 0}</span>
            <span className={`${styles.badge} ${styles.badgeDefault}`}>
              Refunds: {summary?.refundedPayments ?? 0} ({formatCurrency(summary?.refundedAmount)})
            </span>
          </div>

          <div className={styles.tableWrapper}>
            <table className={styles.table} style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Transactions</th>
                  <th>Paid Count</th>
                  <th>Paid Amount</th>
                </tr>
              </thead>
              <tbody>
                {paymentMethods.length > 0 ? (
                  paymentMethods.map((pm) => (
                    <tr key={pm.method}>
                      <td style={{ textTransform: 'uppercase', fontWeight: 600 }}>{pm.method}</td>
                      <td>{pm.count}</td>
                      <td>{pm.paidCount}</td>
                      <td><strong>{formatCurrency(pm.paidAmount)}</strong></td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className={styles.emptyState}>No payment records recorded yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Product & Inventory Analytics */}
        <div className={styles.chartBox}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h3 style={{ margin: 0 }}>Best-Selling Products &amp; Inventory</h3>
              <span style={{ fontSize: '0.78rem', color: '#666' }}>
                Active Products: {summary?.totalProducts ?? 0} • Total Stock: {summary?.totalStock ?? 0} • Low Stock: {summary?.lowStockCount ?? 0}
              </span>
            </div>
            <Link to="/products" className={styles.btnSecondary} style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}>
              Catalog <ArrowUpRight size={14} style={{ marginLeft: '4px' }} />
            </Link>
          </div>
          <div className={styles.tableWrapper}>
            <table className={styles.table} style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Units Sold</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {topBlazers.length > 0 ? (
                  topBlazers.map((b, idx) => (
                    <tr key={`${b.id}-${b.name}-${idx}`}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {b.image_url ? (
                            <img
                              src={resolveMediaUrl(b.image_url)}
                              alt={b.name}
                              loading="lazy"
                              width="36"
                              height="48"
                              onError={(e) => {
                                if (!e.currentTarget.dataset.fb) {
                                  e.currentTarget.dataset.fb = '1';
                                  e.currentTarget.src = '/assets/products/imperial-navy-velvet-front.webp';
                                }
                              }}
                              style={{ width: 36, height: 48, objectFit: 'cover', borderRadius: 3, border: '1px solid #E5E5E5' }}
                            />
                          ) : (
                            <div style={{ width: 36, height: 48, background: '#F7F7F7', border: '1px solid #E5E5E5', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Package size={16} color="#888" />
                            </div>
                          )}
                          <div style={{ fontWeight: 600, color: '#111111' }}>{b.name}</div>
                        </div>
                      </td>
                      <td style={{ color: '#666666' }}>{b.category_name || 'Blazer'}</td>
                      <td><strong>{b.total_units_sold || 0}</strong></td>
                      <td><strong>{formatCurrency(b.revenue)}</strong></td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className={styles.emptyState}>No product sales recorded yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 7. Recent Activity: Recent Orders, Recent Customers & Admin Activity */}
      <div className={styles.dashboardTwoColGrid} style={{ marginBottom: 'var(--space-4)' }}>
        {/* Recent Orders */}
        <div className={styles.chartBox}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ margin: 0 }}>Recent Orders</h3>
            <Link to="/orders" className={styles.btnSecondary} style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}>
              View All <ArrowUpRight size={14} style={{ marginLeft: '4px' }} />
            </Link>
          </div>
          <div className={styles.tableWrapper}>
            <table className={styles.table} style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Patron</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.length > 0 ? (
                  recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link to={`/orders?search=${o.order_number}`} style={{ color: '#111111', fontWeight: 600 }}>
                          #{o.order_number}
                        </Link>
                      </td>
                      <td>
                        <div style={{ color: '#111111' }}>{o.customer_name || 'Client'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#666666' }}>{o.customer_email || '—'}</div>
                      </td>
                      <td><strong>{formatCurrency(o.total)}</strong></td>
                      <td><span className={getOrderStatusBadge(o.status)}>{o.status}</span></td>
                      <td style={{ color: '#999', fontSize: '0.8rem' }}>
                        {new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className={styles.emptyState}>No recent orders recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Customers */}
        <div className={styles.chartBox}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ margin: 0 }}>Recent Customers</h3>
            <Link to="/customers" className={styles.btnSecondary} style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}>
              View All <ArrowUpRight size={14} style={{ marginLeft: '4px' }} />
            </Link>
          </div>
          <div className={styles.tableWrapper}>
            <table className={styles.table} style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Patron</th>
                  <th>Contact</th>
                  <th>Joined</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentCustomers.length > 0 ? (
                  recentCustomers.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600, color: '#111111' }}>{c.full_name}</td>
                      <td>
                        <div style={{ color: '#111111', fontSize: '0.8rem' }}>{c.email || '—'}</div>
                        <div style={{ color: '#666666', fontSize: '0.75rem' }}>{c.phone || '—'}</div>
                      </td>
                      <td style={{ color: '#666666', fontSize: '0.8rem' }}>
                        {new Date(c.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </td>
                      <td>
                        <span className={`${styles.badge} ${c.is_active ? styles.badgeSuccess : styles.badgeDanger}`}>
                          {c.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className={styles.emptyState}>No customers registered yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Administrative Activity & Operational Shortcuts */}
      <div className={styles.dashboardSecondaryGrid}>
        <div className={styles.chartBox}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
            <Activity size={18} />
            <h3 style={{ margin: 0 }}>Recent Administrative Activity</h3>
          </div>
          <div className={styles.tableWrapper}>
            <table className={styles.table} style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Actor</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.length > 0 ? (
                  recentActivity.map((act) => (
                    <tr key={act.id}>
                      <td style={{ fontWeight: 600 }}>{act.action}</td>
                      <td style={{ color: '#666' }}>{act.entity_type}{act.entity_id ? ` #${act.entity_id}` : ''}</td>
                      <td>{act.actor_name}</td>
                      <td style={{ color: '#888', fontSize: '0.8rem' }}>
                        {new Date(act.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className={styles.emptyState}>No recent administrative activity recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className={styles.chartBox}>
          <h3 style={{ marginBottom: '1rem' }}>Atelier Operational Shortcuts</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <Link to="/products" className={styles.btnSecondary} style={{ justifyContent: 'center', padding: '0.75rem' }}>
              + Add New Blazer
            </Link>
            <Link to="/orders" className={styles.btnSecondary} style={{ justifyContent: 'center', padding: '0.75rem' }}>
              Fulfill Orders
            </Link>
            <Link to="/inventory" className={styles.btnSecondary} style={{ justifyContent: 'center', padding: '0.75rem' }}>
              Inventory Health
            </Link>
            <Link to="/settings" className={styles.btnSecondary} style={{ justifyContent: 'center', padding: '0.75rem' }}>
              Store Settings
            </Link>
          </div>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <li style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E5E5E5', paddingBottom: '0.5rem' }}>
              <span>Orders Awaiting Fulfillment</span>
              <Link to="/orders" className={`${styles.badge} ${styles.badgeWarning}`}>
                {summary?.pendingOrders ?? 0} Review
              </Link>
            </li>
            <li style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E5E5E5', paddingBottom: '0.5rem' }}>
              <span>Pending Payments</span>
              <Link to="/payments" className={`${styles.badge} ${styles.badgeDefault}`}>
                {summary?.pendingPayments ?? 0} Inspect
              </Link>
            </li>
            <li style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Low Inventory Variants (&le; 2 units)</span>
              <Link to="/inventory" className={`${styles.badge} ${styles.badgeDefault}`}>
                {summary?.lowStockVariants ?? 0} Restock
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
