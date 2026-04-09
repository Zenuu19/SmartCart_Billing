export default function CartTable({ items, onQtyChange, onDelete, loading = false }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Live Cart Items</h2>
        <span>{items.length} items</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Line Total</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  <td colSpan="6">
                    <div className="skeleton skeleton-row" />
                  </td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-state">No items in this trolley yet.</td>
              </tr>
            ) : (
              items.map((item) => {
                const subtotal = item.quantity * item.unitPrice;
                const discount = (subtotal * (item.discountPercent || 0)) / 100;
                const lineTotal = subtotal - discount;

                return (
                  <tr key={item._id}>
                    <td>
                      <p>{item.itemName}</p>
                      <small>{item.barcode || "No barcode"}</small>
                    </td>
                    <td>{item.category}</td>
                    <td>Rs {item.unitPrice.toFixed(2)}</td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(event) =>
                          onQtyChange(item._id, Number(event.target.value || 1))
                        }
                        className="qty-input"
                      />
                    </td>
                    <td>Rs {lineTotal.toFixed(2)}</td>
                    <td>
                      <button className="danger-btn" onClick={() => onDelete(item._id)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
