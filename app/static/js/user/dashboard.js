document.addEventListener("DOMContentLoaded", function () {
    const chartDataElement = document.getElementById("chart-data");
    if (chartDataElement) {
        window.chartData = JSON.parse(chartDataElement.textContent);
    } else {
        window.chartData = null;
    }

    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = "#9ca3af";

    const weeklyCanvas = document.getElementById("weeklyChart");
    if (weeklyCanvas) {
        const ctxWeekly = weeklyCanvas.getContext("2d");
        new Chart(ctxWeekly, {
            type: "bar",
            data: {
                labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
                datasets: [
                    {
                        data: window.chartData
                            ? window.chartData.weekly
                            : [0, 0, 0, 0, 0, 0, 0],
                        backgroundColor: [
                            "#bdf3cd",
                            "#bdf3cd",
                            "#bdf3cd",
                            "#bdf3cd",
                            "#10b981",
                            "#10b981",
                            "#10b981",
                        ],
                        borderRadius: 10,
                        borderSkipped: false,
                        barThickness: 12,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: "y",
                plugins: {
                    legend: {
                        display: false,
                    },
                },
                scales: {
                    x: {
                        grid: {
                            display: false,
                            drawBorder: false,
                        },
                        min: 0,
                        max: 100,
                        ticks: {
                            stepSize: 10,
                            font: {
                                size: 10,
                                family: "'Inter', sans-serif",
                            },
                        },
                    },
                    y: {
                        grid: {
                            display: false,
                            drawBorder: false,
                        },
                        ticks: {
                            font: {
                                size: 12,
                                family: "'Inter', sans-serif",
                            },
                        },
                    },
                },
            },
        });
    }

    const monthlyCanvas = document.getElementById("monthlyChart");
    if (monthlyCanvas) {
        const ctxMonthly = monthlyCanvas.getContext("2d");
        new Chart(ctxMonthly, {
            type: "bar",
            data: {
                labels: [
                    "January",
                    "February",
                    "March",
                    "April",
                    "May",
                    "June",
                    "July",
                    "August",
                    "September",
                    "October",
                    "November",
                    "December",
                ],
                datasets: [
                    {
                        data: window.chartData
                            ? window.chartData.monthly
                            : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                        backgroundColor: function (context) {
                            const value =
                                context.dataset.data[context.dataIndex];
                            return value > 50 ? "#3b82f6" : "#f59e0b";
                        },
                        borderRadius: 4,
                        barThickness: 16,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false,
                    },
                },
                scales: {
                    x: {
                        grid: {
                            display: false,
                            drawBorder: false,
                        },
                        ticks: {
                            font: {
                                size: 10,
                                family: "'Inter', sans-serif",
                            },
                        },
                    },
                    y: {
                        grid: {
                            color: "#f3f4f6",
                            drawBorder: false,
                        },
                        min: 0,
                        max: 100,
                        ticks: {
                            stepSize: 25,
                            font: {
                                size: 10,
                                family: "'Inter', sans-serif",
                            },
                        },
                    },
                },
            },
        });
    }
});
