import { Bill } from "../models/Bill.js";
import { CartItem } from "../models/CartItem.js";

export async function getDashboardSummary(_req, res) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [activeItems, billedItems, latestBills, revenueAgg, outstandingAgg, todayAgg] = await Promise.all([
    CartItem.countDocuments({ status: "IN_CART" }),
    CartItem.countDocuments({ status: "BILLED" }),
    Bill.find().sort({ createdAt: -1 }).limit(8).lean(),
    Bill.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$grandTotal" },
          totalBills: { $sum: 1 }
        }
      }
    ]),
    Bill.aggregate([
      {
        $group: {
          _id: null,
          outstandingAmount: { $sum: "$dueAmount" },
          unpaidBills: {
            $sum: {
              $cond: [{ $ne: ["$paymentStatus", "PAID"] }, 1, 0]
            }
          }
        }
      }
    ]),
    Bill.aggregate([
      { $match: { createdAt: { $gte: todayStart } } },
      {
        $group: {
          _id: null,
          todayRevenue: { $sum: "$grandTotal" },
          todayBills: { $sum: 1 }
        }
      }
    ])
  ]);

  const revenue = revenueAgg[0] || { totalRevenue: 0, totalBills: 0 };
  const outstanding = outstandingAgg[0] || { outstandingAmount: 0, unpaidBills: 0 };
  const today = todayAgg[0] || { todayRevenue: 0, todayBills: 0 };

  return res.json({
    metrics: {
      activeItems,
      billedItems,
      totalRevenue: Number(revenue.totalRevenue.toFixed(2)),
      totalBills: revenue.totalBills,
      todayRevenue: Number(today.todayRevenue.toFixed(2)),
      todayBills: today.todayBills,
      outstandingAmount: Number(outstanding.outstandingAmount.toFixed(2)),
      unpaidBills: outstanding.unpaidBills
    },
    latestBills
  });
}
