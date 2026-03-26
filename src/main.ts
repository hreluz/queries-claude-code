import { open } from "sqlite";
import sqlite3 from "sqlite3";

import { createSchema } from "./schema";
import { getPendingOrders } from "./queries/order_queries";
import { sendSlackMessage } from "./slack";

async function main() {
  const db = await open({
    filename: "ecommerce.db",
    driver: sqlite3.Database,
  });

  await createSchema(db, false);

  const pendingOrders = await getPendingOrders(db);
  const stalePending = pendingOrders.filter((o) => o.days_since_created > 3);

  console.log(`Orders pending longer than 3 days: ${stalePending.length}`);
  for (const order of stalePending) {
    console.log(
      `Order #${order.order_id} | Customer: ${order.customer_name} | Days pending: ${Math.floor(order.days_since_created)} | Total: $${order.total_amount}`,
    );

    const message =
      `:warning: *Stale Pending Order Alert*\n` +
      `Order #${order.order_id} has been pending for ${Math.floor(order.days_since_created)} days.\n` +
      `*Customer:* ${order.customer_name}\n` +
      `*Phone:* ${order.phone ?? "N/A"}\n` +
      `*Order Total:* $${order.total_amount}`;

    await sendSlackMessage("#order-alerts", message);
  }
}

main();
