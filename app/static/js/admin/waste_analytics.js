document.addEventListener("DOMContentLoaded", () => {
    const chartDataElement = document.getElementById("chart-data");
    const chartData = chartDataElement
        ? JSON.parse(chartDataElement.textContent)
        : null;

    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = "#9ca3af";

    let lineChartInstance = null;
    let pieChartInstance = null;

    const lineCanvas = document.getElementById("lineChart");
    if (lineCanvas) {
        lineChartInstance = new Chart(lineCanvas.getContext("2d"), {
            type: "line",
            data: {
                labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
                datasets: [
                    {
                        label: "Waste",
                        data: chartData
                            ? chartData.weekly
                            : [0, 0, 0, 0, 0, 0, 0],
                        borderColor: "#8b5cf6",
                        backgroundColor: "rgba(139, 92, 246, 0.3)",
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: "#8b5cf6",
                        pointRadius: 4,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "bottom",
                        labels: {
                            usePointStyle: true,
                            pointStyle: "circle",
                            font: { size: 12, weight: "bold" },
                            color: "#111827",
                        },
                    },
                },
                scales: {
                    x: {
                        grid: { display: false, drawBorder: false },
                        ticks: { font: { size: 11 } },
                    },
                    y: {
                        grid: { color: "#f3f4f6", drawBorder: false },
                        min: 0,
                        ticks: { stepSize: 25, font: { size: 11 } },
                    },
                },
            },
        });
    }

    const pieCanvas = document.getElementById("pieChart");
    if (pieCanvas) {
        pieChartInstance = new Chart(pieCanvas.getContext("2d"), {
            type: "pie",
            data: {
                labels:
                    chartData && chartData.weekly_cat_labels.length > 0
                        ? chartData.weekly_cat_labels
                        : ["No Data"],
                datasets: [
                    {
                        data:
                            chartData && chartData.weekly_cat_data.length > 0
                                ? chartData.weekly_cat_data
                                : [1],
                        backgroundColor: [
                            "#84cc16",
                            "#3b82f6",
                            "#8b5cf6",
                            "#2dd4bf",
                            "#eab308",
                            "#ef4444",
                        ],
                        borderWidth: 2,
                        borderColor: "#ffffff",
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "bottom",
                        labels: {
                            usePointStyle: true,
                            pointStyle: "circle",
                            font: { size: 12, weight: "bold" },
                            color: "#111827",
                            padding: 20,
                        },
                    },
                },
            },
        });
    }

    const timeFilter = document.getElementById("timeFilter");
    if (timeFilter && chartData && lineChartInstance && pieChartInstance) {
        timeFilter.addEventListener("change", (e) => {
            const val = e.target.value;
            if (val === "week") {
                lineChartInstance.data.labels = [
                    "Mon",
                    "Tue",
                    "Wed",
                    "Thu",
                    "Fri",
                    "Sat",
                    "Sun",
                ];
                lineChartInstance.data.datasets[0].data = chartData.weekly;
                document.querySelectorAll(".chart-header h3")[0].textContent =
                    "System-Wide Trends | Weekly";

                pieChartInstance.data.labels = chartData.weekly_cat_labels
                    .length
                    ? chartData.weekly_cat_labels
                    : ["No Data"];
                pieChartInstance.data.datasets[0].data = chartData
                    .weekly_cat_data.length
                    ? chartData.weekly_cat_data
                    : [1];
                document.querySelectorAll(".chart-header h3")[1].textContent =
                    "Category-Level Waste Analysis | Weekly";
            } else {
                lineChartInstance.data.labels = [
                    "Jan",
                    "Feb",
                    "Mar",
                    "Apr",
                    "May",
                    "Jun",
                    "Jul",
                    "Aug",
                    "Sep",
                    "Oct",
                    "Nov",
                    "Dec",
                ];
                lineChartInstance.data.datasets[0].data = chartData.monthly;
                document.querySelectorAll(".chart-header h3")[0].textContent =
                    "System-Wide Trends | Monthly";

                pieChartInstance.data.labels = chartData.monthly_cat_labels
                    .length
                    ? chartData.monthly_cat_labels
                    : ["No Data"];
                pieChartInstance.data.datasets[0].data = chartData
                    .monthly_cat_data.length
                    ? chartData.monthly_cat_data
                    : [1];
                document.querySelectorAll(".chart-header h3")[1].textContent =
                    "Category-Level Waste Analysis | Monthly";
            }
            lineChartInstance.update();
            pieChartInstance.update();
        });
    }

    const exportBtn = document.querySelector(".export-btn");
    if (exportBtn) {
        exportBtn.addEventListener("click", () => {
            const originalText = exportBtn.innerHTML;
            exportBtn.innerHTML = `<span><i class="fa-solid fa-spinner fa-spin"></i> Exporting...</span>`;
            exportBtn.disabled = true;

            setTimeout(() => {
                const element = document.getElementById("pdf-content");
                const opt = {
                    margin: 0.3,
                    filename: "Cibus_Waste_Analytics.pdf",
                    image: { type: "jpeg", quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true },
                    jsPDF: {
                        unit: "in",
                        format: "letter",
                        orientation: "landscape",
                    },
                };

                html2pdf()
                    .set(opt)
                    .from(element)
                    .save()
                    .then(() => {
                        exportBtn.innerHTML = originalText;
                        exportBtn.disabled = false;
                    })
                    .catch((err) => {
                        console.error(err);
                        alert("PDF Error");
                        exportBtn.innerHTML = originalText;
                        exportBtn.disabled = false;
                    });
            }, 200);
        });
    }
});
