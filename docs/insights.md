# Reading the shopping history

Each receipt is one trip. Lynx counts **packages bought** and estimates when the shopper might buy more. A checkout cannot establish consumption, remaining inventory, or an actual run-out date.

## How the numbers work

- **Spend** adds quantity × unit price for each line in integer US cents. Unit price is per package. The demo has no separate taxes, fees, refunds or coupon deductions.
- **Units** count packages. Two cartons of milk and one dozen eggs count as three units.
- **Product history** groups names across brands and package sizes. Matching uses Unicode compatibility normalization and ignores case and extra spaces. Different names such as “oat milk” and “oat drink” stay separate.
- **Preferred brand** appears on the most trips for that product. Preferred pack size is the most frequent size within that brand. Split lines get only one vote per trip. Typical quantity is the most common number of packages of the product on a trip, across brands. The most recent purchase breaks ties.
- **Cadence** is the median gap in local calendar days between distinct purchase dates, rounded to the nearest day. Lynx adds that interval to the latest purchase to estimate the next one. A single date gives no estimate. Two dates give only one observed gap.
- **Period filters** include purchases at or after the starting instant. Spend, units, and trips reflect that window. Preferences and cadence use all recorded history for products bought during the window.

For example, buying two cartons on March 1, 8, 15 and 29 gives gaps of 7, 7 and 14 days. The median is 7 days, so the next estimated purchase is April 5. A filter starting March 15 would count four cartons on two trips.

## Offers

Each store refreshes its sample circular weekly at local midnight. Grove Market starts on Monday, Orchard Foods on Tuesday and Coast Co-op on Wednesday. Each example offer discounts one package of a specific product, brand and size. The shopper must have bought that combination at any store. An offer is active from its start time up to, but excluding, its expiry time.

The stores, prices and discounts are illustrative. There is no retailer redemption or live coupon feed. To connect a catalog, supply validated `Offer` records to [matchedOffers](../src/domain.ts) in place of [the sample circular](../src/sample.ts). For a real store integration, use stable product identifiers and account for eligible locations, redemption limits and store time zones.

## Buying and running out

The 7, 30 and 90 day views include today, starting at local midnight on the first date in the window. **Units bought per week** equals the packages bought in that period multiplied by seven and divided by the period length. An incomplete purchase history may understate it. The all-time view omits this rate.

**I ran out today** records one local date per product across brands. Use **Undo today’s entry** to remove it. After at least two logged dates, the app reports the median gap in days between entries. These observations are stored independently of receipts. They never change purchase history or inferred restock dates.
