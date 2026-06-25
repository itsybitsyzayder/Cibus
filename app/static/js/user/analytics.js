document.addEventListener("DOMContentLoaded", () => {
    const chartDataElement = document.getElementById("chart-data");
    if (chartDataElement) {
        window.chartData = JSON.parse(chartDataElement.textContent);
    } else {
        window.chartData = null;
    }

    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = "#9ca3af";

    const ctxWasteConsumed = document
        .getElementById("wasteConsumedChart")
        .getContext("2d");
    new Chart(ctxWasteConsumed, {
        type: "doughnut",
        data: {
            labels: ["Consumed", "Waste"],
            datasets: [
                {
                    data: window.chartData ? window.chartData.ratio : [0, 0],
                    backgroundColor: ["#8bc34a", "#7e57c2"],
                    borderWidth: 0,
                    hoverOffset: 4,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "65%",
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        usePointStyle: true,
                        pointStyle: "circle",
                        padding: 30,
                        font: { size: 11, weight: "bold" },
                        color: "#374151",
                    },
                },
            },
        },
    });

    const ctxCategory = document
        .getElementById("categoryWasteChart")
        .getContext("2d");
    new Chart(ctxCategory, {
        type: "pie",
        data: {
            labels:
                window.chartData && window.chartData.category_labels.length > 0
                    ? window.chartData.category_labels
                    : ["No Data"],
            datasets: [
                {
                    data:
                        window.chartData &&
                        window.chartData.category_data.length > 0
                            ? window.chartData.category_data
                            : [1],
                    backgroundColor: [
                        "#8bc34a",
                        "#7e57c2",
                        "#29b6f6",
                        "#26c6da",
                        "#e53935",
                    ],
                    borderWidth: 1.5,
                    borderColor: "#ffffff",
                    hoverOffset: 4,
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
                        padding: 20,
                        font: { size: 11, weight: "bold" },
                        color: "#374151",
                    },
                },
            },
        },
    });

    let lineChartInstance = null;
    const ctxWeekly = document.getElementById("weeklyWasteChart");
    if (ctxWeekly) {
        lineChartInstance = new Chart(ctxWeekly.getContext("2d"), {
            type: "line",
            data: {
                labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
                datasets: [
                    {
                        label: "Wasted Food",
                        data: window.chartData
                            ? window.chartData.weekly
                            : [0, 0, 0, 0, 0, 0, 0],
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
                        ticks: { font: { size: 10 } },
                    },
                    y: {
                        grid: { color: "#f3f4f6", drawBorder: false },
                        min: 0,
                        ticks: { stepSize: 25, font: { size: 10 } },
                    },
                },
            },
        });
    }

    const timeFilter = document.getElementById("timeFilter");
    if (timeFilter && window.chartData && lineChartInstance) {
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
                lineChartInstance.data.datasets[0].data =
                    window.chartData.weekly;
                document.querySelector(".bottom-charts h2").textContent =
                    "Waste Over Time | Weekly";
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
                lineChartInstance.data.datasets[0].data =
                    window.chartData.monthly;
                document.querySelector(".bottom-charts h2").textContent =
                    "Waste Over Time | Monthly";
            }
            lineChartInstance.update();
        });
    }
});
