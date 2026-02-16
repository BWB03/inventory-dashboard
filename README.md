# Amazon FBA & AWD Inventory Dashboard

A lightweight, client-side web dashboard for Amazon sellers to visualize and analyze their combined FBA (Fulfillment by Amazon) and AWD (Amazon Warehousing and Distribution) inventory.

## Features

- **CSV Upload** — Drag-and-drop or browse to upload AWD and FBA inventory reports exported from Amazon Seller Central
- **Summary Cards** — At-a-glance totals for AWD inventory, FBA available, combined available, and FBA inbound units
- **Charts** — Doughnut chart for inventory distribution by location; bar chart for top products by total inventory
- **Detailed Table** — Full inventory breakdown with color-coded status indicators based on days of supply
- **Fully Client-Side** — No backend or server required; all data stays in your browser

## Getting Started

1. Clone or download this repository
2. Open `index.html` in any modern browser
3. Upload your AWD and FBA CSV reports from Amazon Seller Central
4. Click **Generate Dashboard** to view your inventory analysis

### How to Download Reports from Amazon Seller Central

**AWD Inventory Report:**
1. Go to **Inventory** > **AWD Inventory** > **AWD Reports**
2. Select **AWD Inventory Report** and download the CSV

**FBA Inventory Report:**
1. Go to **Inventory** > **FBA Inventory** > **FBA Reports**
2. Select **FBA Inventory Report** and download the CSV

## Tech Stack

- HTML5, CSS3, Vanilla JavaScript
- [PapaParse](https://www.papaparse.com/) — CSV parsing
- [Chart.js](https://www.chartjs.org/) — Data visualization

## License

This project is licensed under the [MIT License](LICENSE).
