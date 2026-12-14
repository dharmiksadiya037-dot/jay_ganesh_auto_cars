/**
 * Build the admin inventory summary from car documents.
 * Cars should include the select:false purchase/sold fields.
 */
export const buildInventorySummary = (cars) => {
  const summary = {
    total: cars.length,
    available: 0,
    reserved: 0,
    sold: 0,
    investment: 0,
    expectedRevenue: 0,
    expectedProfit: 0,
    realisedRevenue: 0,
    realisedProfit: 0,
    missingCost: 0,
  };

  for (const car of cars) {
    summary[car.status] = (summary[car.status] || 0) + 1;
    const purchase = Number(car.purchasePrice) || 0;
    const price = Number(car.price) || 0;

    if (car.status === "sold") {
      const soldPrice = Number(car.soldPrice) || price;
      summary.realisedRevenue += soldPrice;
      summary.realisedProfit += soldPrice - purchase;
    } else {
      summary.investment += purchase;
      summary.expectedRevenue += price;
    }

    if (!purchase) summary.missingCost += 1;
  }

  summary.expectedProfit = summary.expectedRevenue - summary.investment;
  return summary;
};

export default buildInventorySummary;
