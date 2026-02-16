let awdData = null;
let fbaData = null;
let locationChart = null;
let productChart = null;

// File upload handlers
document.getElementById('awdFile').addEventListener('change', function(e) {
    handleFileUpload(e.target.files[0], 'awd');
});

document.getElementById('fbaFile').addEventListener('change', function(e) {
    handleFileUpload(e.target.files[0], 'fba');
});

// Drag and drop
['awdBox', 'fbaBox'].forEach(boxId => {
    const box = document.getElementById(boxId);
    box.addEventListener('dragover', (e) => {
        e.preventDefault();
        box.style.borderColor = '#667eea';
    });

    box.addEventListener('dragleave', () => {
        box.style.borderColor = '#ccc';
    });

    box.addEventListener('drop', (e) => {
        e.preventDefault();
        box.style.borderColor = '#ccc';
        const file = e.dataTransfer.files[0];
        const type = boxId === 'awdBox' ? 'awd' : 'fba';
        handleFileUpload(file, type);
    });
});

function handleFileUpload(file, type) {
    if (!file || !file.name.endsWith('.csv')) {
        showError('Please upload a valid CSV file');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        const content = e.target.result;

        if (type === 'awd') {
            parseAWDFile(content, file.name);
        } else {
            parseFBAFile(content, file.name);
        }
    };
    reader.readAsText(file);
}

function parseAWDFile(content, fileName) {
    try {
        // Skip first 3 lines for AWD report
        const lines = content.split('\n');
        const headerLine = lines.findIndex(line => line.includes('Product Name'));

        if (headerLine === -1) {
            showError('Invalid AWD report format. Cannot find header row.');
            return;
        }

        const csvContent = lines.slice(headerLine).join('\n');

        Papa.parse(csvContent, {
            header: true,
            dynamicTyping: true,
            skipEmptyLines: true,
            complete: function(results) {
                awdData = results.data;
                document.getElementById('awdBox').classList.add('uploaded');
                document.getElementById('awdFileName').textContent = `\u2713 ${fileName}`;
                checkBothFilesUploaded();
                hideError();
            }
        });
    } catch (error) {
        showError('Error parsing AWD file: ' + error.message);
    }
}

function parseFBAFile(content, fileName) {
    try {
        Papa.parse(content, {
            header: true,
            dynamicTyping: true,
            skipEmptyLines: true,
            complete: function(results) {
                fbaData = results.data;
                document.getElementById('fbaBox').classList.add('uploaded');
                document.getElementById('fbaFileName').textContent = `\u2713 ${fileName}`;
                checkBothFilesUploaded();
                hideError();
            }
        });
    } catch (error) {
        showError('Error parsing FBA file: ' + error.message);
    }
}

function checkBothFilesUploaded() {
    if (awdData && fbaData) {
        document.getElementById('generateBtn').classList.add('active');
    }
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.textContent = message;
    errorDiv.classList.add('visible');
}

function hideError() {
    document.getElementById('errorMessage').classList.remove('visible');
}

document.getElementById('generateBtn').addEventListener('click', generateDashboard);

function generateDashboard() {
    if (!awdData || !fbaData) {
        showError('Please upload both reports before generating the dashboard');
        return;
    }

    try {
        // Process and combine data
        const combinedData = processCombinedInventory();

        // Update summary cards
        updateSummaryCards(combinedData);

        // Generate charts
        generateCharts(combinedData);

        // Populate table
        populateTable(combinedData.items);

        // Show dashboard
        document.getElementById('uploadSection').style.display = 'none';
        document.getElementById('dashboard').classList.add('visible');

        // Update date
        const today = new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        document.getElementById('dashboardDate').textContent = `Generated on ${today}`;
    } catch (error) {
        showError('Error generating dashboard: ' + error.message);
    }
}

function processCombinedInventory() {
    // Create a map of FBA inventory by SKU
    const fbaMap = new Map();
    fbaData.forEach(item => {
        const sku = item.sku || item.SKU;
        if (sku) {
            fbaMap.set(sku, {
                available: item.available || 0,
                inbound: item['inbound-quantity'] || 0,
                daysOfSupply: item['days-of-supply'] || 0,
                productName: item['product-name'] || item['Product Name'] || ''
            });
        }
    });

    const items = [];
    let totalAwd = 0;
    let totalFba = 0;
    let totalInbound = 0;

    // Process AWD data and merge with FBA
    awdData.forEach(awdItem => {
        const sku = awdItem.SKU;
        const awdUnits = awdItem['Available in AWD (units)'] || 0;
        const awdFbaUnits = awdItem['Available in FBA (units)'] || 0;
        const awdDaysOfSupply = awdItem['Days of Supply (days)'] || 0;

        totalAwd += awdUnits;

        const fbaInfo = fbaMap.get(sku) || { available: awdFbaUnits, inbound: 0, daysOfSupply: awdDaysOfSupply };

        totalFba += fbaInfo.available;
        totalInbound += fbaInfo.inbound;

        items.push({
            productName: awdItem['Product Name'] || fbaInfo.productName,
            sku: sku,
            asin: awdItem.ASIN,
            awdUnits: awdUnits,
            fbaAvailable: fbaInfo.available,
            fbaInbound: fbaInfo.inbound,
            daysOfSupply: Math.max(awdDaysOfSupply, fbaInfo.daysOfSupply)
        });
    });

    // Add FBA-only items (not in AWD)
    fbaData.forEach(fbaItem => {
        const sku = fbaItem.sku || fbaItem.SKU;
        if (!items.find(item => item.sku === sku)) {
            const fbaAvailable = fbaItem.available || 0;
            const fbaInbound = fbaItem['inbound-quantity'] || 0;

            totalFba += fbaAvailable;
            totalInbound += fbaInbound;

            items.push({
                productName: fbaItem['product-name'] || fbaItem['Product Name'],
                sku: sku,
                asin: fbaItem.asin || fbaItem.ASIN,
                awdUnits: 0,
                fbaAvailable: fbaAvailable,
                fbaInbound: fbaInbound,
                daysOfSupply: fbaItem['days-of-supply'] || 0
            });
        }
    });

    return {
        items: items,
        totalAwd: totalAwd,
        totalFba: totalFba,
        totalInbound: totalInbound,
        totalCombined: totalAwd + totalFba
    };
}

function updateSummaryCards(data) {
    document.getElementById('awdTotal').textContent = data.totalAwd.toLocaleString();
    document.getElementById('fbaTotal').textContent = data.totalFba.toLocaleString();
    document.getElementById('combinedTotal').textContent = data.totalCombined.toLocaleString();
    document.getElementById('inboundTotal').textContent = data.totalInbound.toLocaleString();
}

function generateCharts(data) {
    // Destroy existing charts if they exist
    if (locationChart) locationChart.destroy();
    if (productChart) productChart.destroy();

    // Location chart
    const locationCtx = document.getElementById('locationChart').getContext('2d');
    locationChart = new Chart(locationCtx, {
        type: 'doughnut',
        data: {
            labels: ['AWD Inventory', 'FBA Available', 'FBA Inbound'],
            datasets: [{
                data: [data.totalAwd, data.totalFba, data.totalInbound],
                backgroundColor: ['#28a745', '#007bff', '#17a2b8'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });

    // Product chart
    const topProducts = data.items
        .map(item => ({
            name: item.productName.substring(0, 35) + (item.productName.length > 35 ? '...' : ''),
            total: item.awdUnits + item.fbaAvailable
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 6);

    const productCtx = document.getElementById('productChart').getContext('2d');
    productChart = new Chart(productCtx, {
        type: 'bar',
        data: {
            labels: topProducts.map(item => item.name),
            datasets: [{
                label: 'Total Available Units',
                data: topProducts.map(item => item.total),
                backgroundColor: 'rgba(102, 126, 234, 0.8)',
                borderColor: 'rgba(102, 126, 234, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

function populateTable(items) {
    const tbody = document.getElementById('inventoryTableBody');
    tbody.innerHTML = '';

    items.forEach(item => {
        const totalAvailable = item.awdUnits + item.fbaAvailable;
        const statusClass = item.daysOfSupply > 180 ? 'status-good' :
                          item.daysOfSupply > 60 ? 'status-warning' : 'status-danger';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td><span class="status-indicator ${statusClass}"></span></td>
            <td class="product-name" title="${item.productName}">${item.productName}</td>
            <td>${item.sku}</td>
            <td>${item.awdUnits.toLocaleString()}</td>
            <td>${item.fbaAvailable.toLocaleString()}</td>
            <td>${item.fbaInbound.toLocaleString()}</td>
            <td><strong>${totalAvailable.toLocaleString()}</strong></td>
            <td>${item.daysOfSupply} days</td>
        `;
        tbody.appendChild(row);
    });
}

function resetDashboard() {
    awdData = null;
    fbaData = null;
    document.getElementById('awdBox').classList.remove('uploaded');
    document.getElementById('fbaBox').classList.remove('uploaded');
    document.getElementById('awdFileName').textContent = '';
    document.getElementById('fbaFileName').textContent = '';
    document.getElementById('awdFile').value = '';
    document.getElementById('fbaFile').value = '';
    document.getElementById('generateBtn').classList.remove('active');
    document.getElementById('dashboard').classList.remove('visible');
    document.getElementById('uploadSection').style.display = 'block';
    hideError();
}
