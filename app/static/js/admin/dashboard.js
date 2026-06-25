document.addEventListener("DOMContentLoaded", () => {
    const chartDataElement = document.getElementById("chart-data");
    const chartData = chartDataElement
        ? JSON.parse(chartDataElement.textContent)
        : null;

    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = "#9ca3af";

    let trendChartInstance = null;
    const trendCanvas = document.getElementById("monthlyTrendsChart");

    if (trendCanvas) {
        const ctxTrend = trendCanvas.getContext("2d");
        trendChartInstance = new Chart(ctxTrend, {
            type: "line",
            data: {
                labels: [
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
                ],
                datasets: [
                    {
                        label: "Total Waste",
                        data: chartData ? chartData.monthly : Array(12).fill(0),
                        borderColor: "#7e57c2",
                        backgroundColor: "#7e57c2",
                        tension: 0.4,
                        pointBackgroundColor: "#7e57c2",
                        pointBorderColor: "#fff",
                        pointBorderWidth: 2,
                        pointRadius: 4,
                        borderWidth: 2,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: {
                        grid: { display: false, drawBorder: false },
                        ticks: { font: { size: 11 } },
                    },
                    y: {
                        grid: { color: "#f3f4f6", drawBorder: false },
                        min: 0,
                        ticks: { stepSize: 20, font: { size: 11 } },
                    },
                },
            },
        });
    }

    const timeFilter = document.getElementById("timeFilter");
    if (timeFilter && chartData && trendChartInstance) {
        timeFilter.addEventListener("change", (e) => {
            const val = e.target.value;
            if (val === "week") {
                trendChartInstance.data.labels = [
                    "Mon",
                    "Tue",
                    "Wed",
                    "Thu",
                    "Fri",
                    "Sat",
                    "Sun",
                ];
                trendChartInstance.data.datasets[0].data = chartData.weekly;
            } else {
                trendChartInstance.data.labels = [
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
                trendChartInstance.data.datasets[0].data = chartData.monthly;
            }
            trendChartInstance.update();
        });
    }
});
