import { pool } from '../config/db.js';

const TZ = 'Asia/Kolkata';

export const getOverview = async () => {
  const [
    orderStatsRes,
    customerStatsRes,
    productCountRes,
    inventoryRes,
    paymentStatsRes,
    paymentMethodRes,
    customerGrowthRes,
    recentOrdersRes,
    recentCustomersRes,
    recentActivityRes,
    topBlazersRes,
  ] = await Promise.all([
    // Gross sales & order status breakdown (single table scan, excludes cancelled/refunded from gross sales)
    pool.query(`
      SELECT
        COUNT(*)::int AS total_orders,
        COALESCE(SUM(total) FILTER (WHERE status NOT IN ('cancelled', 'refunded')), 0) AS gross_sales,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_orders,
        COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed_orders,
        COUNT(*) FILTER (WHERE status = 'shipped')::int AS shipped_orders,
        COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered_orders,
        COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_orders
      FROM orders
    `),
    // Customer analytics: total, new (last 30 days IST), returning (>=2 non-cancelled orders)
    pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS total_customers,
        (SELECT COUNT(*)::int FROM users WHERE role = 'customer' AND (created_at AT TIME ZONE '${TZ}')::date >= ((NOW() AT TIME ZONE '${TZ}')::date - 30)) AS new_customers,
        (SELECT COUNT(*)::int FROM (
          SELECT user_id FROM orders
          WHERE user_id IS NOT NULL AND status NOT IN ('cancelled', 'refunded')
          GROUP BY user_id HAVING COUNT(*) >= 2
        ) r) AS returning_customers
    `),
    // Active products
    pool.query('SELECT COUNT(*)::int AS total_products FROM products WHERE is_active = true'),
    // Inventory overview
    pool.query(`
      SELECT
        COALESCE(SUM(stock_quantity), 0)::int AS total_stock,
        COUNT(DISTINCT product_id) FILTER (WHERE stock_quantity <= 2)::int AS low_stock_products,
        COUNT(*) FILTER (WHERE stock_quantity <= 2)::int AS low_stock_variants
      FROM product_variants
    `),
    // Payment analytics (paid revenue excludes cancelled/refunded linked orders; prevents double-counting)
    pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE p.status = 'created')::int AS pending_payments,
        COUNT(*) FILTER (WHERE p.status = 'paid')::int AS successful_payments,
        COUNT(*) FILTER (WHERE p.status = 'failed')::int AS failed_payments,
        COUNT(*) FILTER (WHERE p.status = 'refunded')::int AS refunded_payments,
        COALESCE(SUM(p.amount) FILTER (
          WHERE p.status = 'paid'
            AND (o.id IS NULL OR o.status NOT IN ('cancelled', 'refunded'))
        ), 0) AS paid_revenue,
        COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'refunded'), 0) AS refunded_amount,
        COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'created'), 0) AS pending_payment_amount
      FROM payments p
      LEFT JOIN orders o ON o.id = p.order_id
    `),
    // Payment method breakdown
    pool.query(`
      SELECT
        COALESCE(provider::text, 'unknown') AS method,
        COUNT(*)::int AS count,
        COUNT(*) FILTER (WHERE status = 'paid')::int AS paid_count,
        COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS paid_amount
      FROM payments
      GROUP BY provider
      ORDER BY paid_amount DESC, count DESC
    `),
    // Customer growth (last 6 months in IST)
    pool.query(`
      SELECT
        to_char(date_trunc('month', created_at AT TIME ZONE '${TZ}'), 'YYYY-MM') AS month,
        COUNT(*)::int AS new_customers
      FROM users
      WHERE role = 'customer'
        AND (created_at AT TIME ZONE '${TZ}') >= date_trunc('month', NOW() AT TIME ZONE '${TZ}') - INTERVAL '5 months'
      GROUP BY date_trunc('month', created_at AT TIME ZONE '${TZ}')
      ORDER BY month ASC
    `),
    // Recent Orders (LEFT JOIN users so POS/guest orders also appear)
    pool.query(`
      SELECT o.id, o.order_number, o.total, o.status, o.created_at,
        COALESCE(u.full_name, 'Walk-in Patron') AS customer_name,
        COALESCE(u.email, '') AS customer_email
      FROM orders o
      LEFT JOIN users u ON u.id = o.user_id
      ORDER BY o.created_at DESC
      LIMIT 6
    `),
    // Recent Customers (5)
    pool.query(`
      SELECT id, full_name, email, phone, is_active, created_at
      FROM users
      WHERE role = 'customer'
      ORDER BY created_at DESC
      LIMIT 5
    `),
    // Recent Administrative Activity (non-sensitive summary from audit_logs)
    pool.query(`
      SELECT a.id, a.action, a.entity_type, a.entity_id, a.created_at,
        COALESCE(u.full_name, 'System') AS actor_name
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.created_at DESC
      LIMIT 6
    `),
    // Top Products (5)
    getTopBlazers(5),
  ]);

  const grossSales = Number(orderStatsRes.rows[0]?.gross_sales || 0);
  const paidRevenue = Number(paymentStatsRes.rows[0]?.paid_revenue || 0);
  const refundedAmount = Number(paymentStatsRes.rows[0]?.refunded_amount || 0);
  const pendingPaymentAmount = Number(paymentStatsRes.rows[0]?.pending_payment_amount || 0);
  const totalRevenue = paidRevenue;

  const totalOrders = Number(orderStatsRes.rows[0]?.total_orders || 0);
  const totalCustomers = Number(customerStatsRes.rows[0]?.total_customers || 0);
  const newCustomers = Number(customerStatsRes.rows[0]?.new_customers || 0);
  const returningCustomers = Number(customerStatsRes.rows[0]?.returning_customers || 0);
  const totalProducts = Number(productCountRes.rows[0]?.total_products || 0);
  const totalStock = Number(inventoryRes.rows[0]?.total_stock || 0);

  const pendingOrders = Number(orderStatsRes.rows[0]?.pending_orders || 0);
  const confirmedOrders = Number(orderStatsRes.rows[0]?.confirmed_orders || 0);
  const shippedOrders = Number(orderStatsRes.rows[0]?.shipped_orders || 0);
  const deliveredOrders = Number(orderStatsRes.rows[0]?.delivered_orders || 0);
  const cancelledOrders = Number(orderStatsRes.rows[0]?.cancelled_orders || 0);

  const pendingPayments = Number(paymentStatsRes.rows[0]?.pending_payments || 0);
  const successfulPayments = Number(paymentStatsRes.rows[0]?.successful_payments || 0);
  const failedPayments = Number(paymentStatsRes.rows[0]?.failed_payments || 0);
  const refundedPayments = Number(paymentStatsRes.rows[0]?.refunded_payments || 0);

  const lowStockCount = Number(inventoryRes.rows[0]?.low_stock_products || 0);
  const lowStockVariants = Number(inventoryRes.rows[0]?.low_stock_variants || 0);

  return {
    totalRevenue,
    total_revenue: totalRevenue,
    paidRevenue,
    paid_revenue: paidRevenue,
    grossSales,
    gross_sales: grossSales,
    refundedAmount,
    refunded_amount: refundedAmount,
    pendingPaymentAmount,
    pending_payment_amount: pendingPaymentAmount,
    salesRevenue: grossSales,
    sales_revenue: grossSales,

    totalOrders,
    total_orders: totalOrders,
    totalCustomers,
    total_customers: totalCustomers,
    newCustomers,
    new_customers: newCustomers,
    returningCustomers,
    returning_customers: returningCustomers,
    totalProducts,
    total_products: totalProducts,

    totalStock,
    total_stock: totalStock,
    total_stock_units: totalStock,

    pendingOrders,
    pending_orders: pendingOrders,
    confirmedOrders,
    confirmed_orders: confirmedOrders,
    shippedOrders,
    shipped_orders: shippedOrders,
    deliveredOrders,
    delivered_orders: deliveredOrders,
    completedOrders: deliveredOrders,
    completed_orders: deliveredOrders,
    cancelledOrders,
    cancelled_orders: cancelledOrders,

    pendingPayments,
    pending_payments: pendingPayments,
    successfulPayments,
    successful_payments: successfulPayments,
    failedPayments,
    failed_payments: failedPayments,
    refundedPayments,
    refunded_payments: refundedPayments,
    paymentMethods: paymentMethodRes.rows.map((r) => ({
      method: r.method,
      count: Number(r.count || 0),
      paidCount: Number(r.paid_count || 0),
      paidAmount: Number(r.paid_amount || 0),
    })),

    customerGrowth: customerGrowthRes.rows.map((r) => ({
      month: r.month,
      newCustomers: Number(r.new_customers || 0),
    })),

    lowStockCount,
    low_stock_count: lowStockCount,
    lowStockVariants,
    low_stock_variants: lowStockVariants,

    recentOrders: recentOrdersRes.rows,
    recent_orders: recentOrdersRes.rows,
    recentCustomers: recentCustomersRes.rows,
    recent_customers: recentCustomersRes.rows,
    recentActivity: recentActivityRes.rows,
    recent_activity: recentActivityRes.rows,
    topBlazers: topBlazersRes,
    top_blazers: topBlazersRes,
  };
};

export const getRevenueTrends = async ({ range = '30d', granularity, startDate, endDate, days: daysParam }) => {
  // Determine bucket granularity: 'day' | 'week' | 'month'
  let bucket = 'day';
  if (granularity === 'weekly' || granularity === 'week' || range === 'weekly') bucket = 'week';
  else if (granularity === 'monthly' || granularity === 'month' || range === 'monthly') bucket = 'month';

  const params = [];
  let dateFilterSql = '';

  if (startDate && endDate) {
    params.push(startDate, endDate);
    dateFilterSql = `AND (o.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date`;
  } else {
    let days = 30;
    if (range === '7d' || daysParam === '7') days = 7;
    else if (range === '90d' || daysParam === '90') days = 90;
    else if (range === '1y' || daysParam === '365' || bucket === 'month') days = 365;
    else if (bucket === 'week' && range === 'weekly') days = 84;
    else if (Number(daysParam)) days = Math.max(1, Math.min(3650, Number(daysParam)));

    params.push(days);
    dateFilterSql = `AND (o.created_at AT TIME ZONE '${TZ}')::date >= ((NOW() AT TIME ZONE '${TZ}')::date - ($1::int * INTERVAL '1 day'))`;
  }

  const formatStr = bucket === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';

  // Aggregate orders (gross sales + order count) and paid payments separately by bucket to avoid double-counting
  const { rows: orderRows } = await pool.query(
    `SELECT
       to_char(date_trunc('${bucket}', o.created_at AT TIME ZONE '${TZ}'), '${formatStr}') AS date,
       COUNT(*)::int AS orders_count,
       COALESCE(SUM(o.total) FILTER (WHERE o.status NOT IN ('cancelled', 'refunded')), 0) AS gross_sales
     FROM orders o
     WHERE 1=1 ${dateFilterSql}
     GROUP BY date_trunc('${bucket}', o.created_at AT TIME ZONE '${TZ}')
     ORDER BY date ASC`,
    params
  );

  let payDateFilterSql = '';
  if (startDate && endDate) {
    payDateFilterSql = `AND (p.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1::date AND $2::date`;
  } else {
    payDateFilterSql = `AND (p.created_at AT TIME ZONE '${TZ}')::date >= ((NOW() AT TIME ZONE '${TZ}')::date - ($1::int * INTERVAL '1 day'))`;
  }

  const { rows: payRows } = await pool.query(
    `SELECT
       to_char(date_trunc('${bucket}', p.created_at AT TIME ZONE '${TZ}'), '${formatStr}') AS date,
       COALESCE(SUM(p.amount) FILTER (
         WHERE p.status = 'paid'
           AND (o.id IS NULL OR o.status NOT IN ('cancelled', 'refunded'))
       ), 0) AS paid_revenue,
       COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'refunded'), 0) AS refunds
     FROM payments p
     LEFT JOIN orders o ON o.id = p.order_id
     WHERE 1=1 ${payDateFilterSql}
     GROUP BY date_trunc('${bucket}', p.created_at AT TIME ZONE '${TZ}')
     ORDER BY date ASC`,
    params
  );

  const dateMap = {};
  for (const r of orderRows) {
    dateMap[r.date] = {
      date: r.date,
      sales: Number(r.gross_sales || 0),
      grossSales: Number(r.gross_sales || 0),
      paidRevenue: 0,
      refunds: 0,
      ordersCount: Number(r.orders_count || 0),
    };
  }
  for (const p of payRows) {
    if (!dateMap[p.date]) {
      dateMap[p.date] = {
        date: p.date,
        sales: 0,
        grossSales: 0,
        paidRevenue: 0,
        refunds: 0,
        ordersCount: 0,
      };
    }
    dateMap[p.date].paidRevenue = Number(p.paid_revenue || 0);
    dateMap[p.date].refunds = Number(p.refunds || 0);
  }

  return Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));
};

export const getTopBlazers = async (limit = 5) => {
  const safeLimit = Math.max(1, Math.min(20, Number(limit) || 5));
  const { rows } = await pool.query(
    `SELECT
       COALESCE(p.id, 0) AS id,
       COALESCE(p.name, oi.product_name, 'Blazer') AS name,
       COALESCE(p.slug, oi.product_slug, '') AS slug,
       COALESCE(c.name, 'Sartorial') AS category_name,
       COALESCE(SUM(oi.quantity), 0)::int AS total_units_sold,
       COALESCE(SUM(COALESCE(oi.line_total, oi.quantity * oi.unit_price)), 0) AS revenue,
       COALESCE(
         MAX((SELECT url FROM product_images img WHERE img.product_id = p.id ORDER BY img.is_primary DESC LIMIT 1)),
         MAX(oi.product_image_url),
         MAX(oi.image_url)
       ) AS image_url
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id AND o.status NOT IN ('cancelled', 'refunded')
     LEFT JOIN products p ON p.id = oi.product_id
     LEFT JOIN categories c ON c.id = p.category_id
     GROUP BY COALESCE(p.id, 0), COALESCE(p.name, oi.product_name, 'Blazer'), COALESCE(p.slug, oi.product_slug, ''), COALESCE(c.name, 'Sartorial')
     ORDER BY total_units_sold DESC, revenue DESC
     LIMIT $1`,
    [safeLimit]
  );
  return rows;
};

export const getCategoryBreakdown = async () => {
  const { rows } = await pool.query(
    `SELECT c.name, COUNT(DISTINCT p.id)::int AS products_count,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS total_revenue
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     LEFT JOIN order_items oi ON oi.product_id = p.id
     GROUP BY c.id, c.name
     ORDER BY total_revenue DESC`
  );
  return rows;
};

export const getInventoryHealth = async () => {
  const { rows: lowStock } = await pool.query(
    `SELECT p.name AS product_name, pv.sku, pv.size, pv.stock_quantity
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     WHERE pv.stock_quantity <= 2
     ORDER BY pv.stock_quantity ASC
     LIMIT 15`
  );
  return lowStock;
};
