function openReceiptWindow(bill) {
  const popup = window.open("", "_blank", "width=420,height=720");
  if (!popup) return;

  const store = bill.store || {};
  const customer = bill.customer || {};
  const rows = (bill.items || [])
    .map(
      (item) =>
        `<tr><td>${item.itemName}</td><td>${item.quantity}</td><td>${Number(item.unitPrice || 0).toFixed(2)}</td><td>${Number(item.lineTotal || 0).toFixed(2)}</td></tr>`
    )
    .join("");

  popup.document.write(`
    <html>
      <head><title>${bill.invoiceNumber}</title></head>
      <body style="font-family:Arial,sans-serif;padding:16px;color:#111;">
        <h2 style="margin:0;">${store.storeName || "Super Mart"}</h2>
        <p style="margin:4px 0;">${store.addressLine1 || ""} ${store.city || ""}</p>
        <p style="margin:4px 0;">Invoice: ${bill.invoiceNumber}</p>
        <p style="margin:4px 0;">Customer: ${customer.name || "Walk-in Customer"} ${customer.mobile || ""}</p>
        <table width="100%" border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;margin-top:10px;">
          <thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p><strong>Subtotal:</strong> Rs ${Number(bill.subtotal || 0).toFixed(2)}</p>
        <p><strong>Tax:</strong> Rs ${Number(bill.taxAmount || 0).toFixed(2)}</p>
        <p><strong>Grand Total:</strong> Rs ${Number(bill.grandTotal || 0).toFixed(2)}</p>
        <p><strong>Paid:</strong> Rs ${Number(bill.customerPaid || 0).toFixed(2)} | <strong>Due:</strong> Rs ${Number(bill.dueAmount || 0).toFixed(2)}</p>
        <p>${store.footerMessage || "Thank you for shopping with us."}</p>
      </body>
    </html>
  `);
  popup.document.close();
  popup.focus();
  popup.print();
}

export default function BillHistory({ bills, filters, onFiltersChange, loading = false }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Recent Bills</h2>
      </div>
      <div className="history-filters">
        <input
          placeholder="Filter by customer mobile"
          value={filters.mobile}
          onChange={(e) => onFiltersChange({ ...filters, mobile: e.target.value })}
        />
        <select
          value={filters.paymentStatus}
          onChange={(e) => onFiltersChange({ ...filters, paymentStatus: e.target.value })}
        >
          <option value="">All Payments</option>
          <option value="PAID">Paid</option>
          <option value="PARTIAL">Partial</option>
          <option value="UNPAID">Unpaid</option>
        </select>
      </div>
      <div className="history-list">
        {loading &&
          Array.from({ length: 3 }).map((_, idx) => (
            <article key={`history-skeleton-${idx}`} className="history-card">
              <div className="skeleton skeleton-card" />
            </article>
          ))}
        {!loading && bills.length === 0 && <p className="empty-state">No bills generated yet.</p>}
        {!loading && bills.map((bill) => (
          <article key={bill._id} className="history-card">
            <div>
              <h4>{bill.invoiceNumber}</h4>
              <p>
                {bill.store?.storeName || "Store"} · Trolley {bill.trolleyId}
              </p>
              <p>
                {bill.customer?.name || "Walk-in Customer"}
                {bill.customer?.mobile ? ` · ${bill.customer.mobile}` : ""}
              </p>
              <p>
                {bill.paymentMethod} · {bill.paymentStatus}
                {bill.dueAmount > 0
                  ? ` · Due Rs ${bill.dueAmount.toFixed(2)}`
                  : bill.balance > 0
                    ? ` · Return Rs ${bill.balance.toFixed(2)}`
                    : ""}
              </p>
              {bill.paymentReference && <p>Ref: {bill.paymentReference}</p>}
              {bill.notes && <p>Note: {bill.notes}</p>}
            </div>
            <div className="history-actions">
              <strong>Rs {Number(bill.grandTotal || 0).toFixed(2)}</strong>
              <button type="button" className="ghost-btn" onClick={() => openReceiptWindow(bill)}>
                Print
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
