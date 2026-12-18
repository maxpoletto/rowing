// Shared interactive line chart for the SRV club-history sites
// (Preis der Ehrenmitglieder and President's Cup).
//
// Renders one club-per-line points-over-years chart into #chart, with a button
// grid (#controls) and a clear-selection button (#clear-selection).
//
// Expects a CSV with columns: Year, ClubLongName, ClubShortName, Points.
// Usage:  renderPreiseChart({ csvUrl: "pc-history.csv" });

function renderPreiseChart(config) {
    const margin = { top: 20, right: 150, bottom: 30, left: 50 };
    if (window.innerWidth <= 768) {
        margin.right = 75;
    }

    function getChartDimensions() {
        const containerWidth = document.getElementById('chart').offsetWidth;
        const width = Math.max(300, containerWidth - margin.left - margin.right);
        const height = Math.max(250, Math.min(750, width * 0.5)) - margin.top - margin.bottom;
        return { width, height };
    }

    let dimensions = getChartDimensions();
    let width = dimensions.width;
    let height = dimensions.height;

    const svg = d3.select("#chart")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
        .attr("preserveAspectRatio", "xMidYMid meet")
        .style("overflow", "visible")
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const tooltip = d3.select("body").append("div")
        .attr("class", "tooltip")
        .style("opacity", 0);

    let selectedClubs = new Set();
    let normalized = false;  // toggled by the "Normalized" checkbox

    d3.csv(config.csvUrl).then(function (data) {
        const processedData = data.map(d => ({
            year: +d["Year"],
            club: d["ClubShortName"],
            clublong: d["ClubLongName"],
            points: +d["Points"]
        }));

        // Get unique years and clubs
        const years = [...new Set(processedData.map(d => d.year))].sort();
        const clubs = [...new Set(processedData.map(d => d.club))].sort();

        // Winner (max) points per year, for the "Normalized" view.
        const maxByYear = new Map();
        years.forEach(year => {
            maxByYear.set(year, d3.max(processedData.filter(d => d.year === year), d => d.points));
        });
        // Plotted value: raw points, or % of that year's winner when normalized.
        const yValue = d => normalized ? (d.points / maxByYear.get(d.year)) * 100 : d.points;

        // Create mapping from short names to long names
        const clubLongNames = new Map();
        processedData.forEach(d => {
            if (!clubLongNames.has(d.club)) {
                clubLongNames.set(d.club, d.clublong);
            }
        });

        // Calculate ranks by year
        const ranksByYear = new Map();
        years.forEach(year => {
            // Get all clubs that competed in this year, sorted by points (descending)
            const yearData = processedData
                .filter(d => d.year === year)
                .sort((a, b) => b.points - a.points)

            // Assign ranks, handling ties
            const yearRanks = new Map();
            let currentRank = 1;
            for (let i = 0; i < yearData.length; i++) {
                const club = yearData[i];

                // If this isn't the first entry and points are different from previous, update rank
                if (i > 0 && yearData[i].points !== yearData[i-1].points) {
                    currentRank = i + 1;
                }

                yearRanks.set(club.club, currentRank);
            }

            ranksByYear.set(year, yearRanks);
        });

        // Assemble annual point data by club
        const dataByClub = clubs.map(club => {
            const clubData = years.map(year => {
                const yearData = processedData.find(d => d.club === club && d.year === year);
                return {
                    year: year,
                    points: yearData ? yearData.points : null
                };
            }).filter(d => d.points !== null);

            return {
                club: club,
                values: clubData
            };
        }).filter(d => d.values.length > 0);

        // Create scales
        const xScale = d3.scaleLinear()
            .domain(d3.extent(years))
            .range([0, width]);

        const yScale = d3.scaleLinear()
            .domain([0, d3.max(processedData, d => d.points)])
            .range([height, 0]);

        const colors = [
            // Color palette from https://coolors.co/palettes/popular/gradient
            "#88d4ab", "#78c6a3", "#67b99a", "#56ab91", "#469d89", "#358f80",
            "#ffea00", "#ffdd00", "#ffd000", "#ffc300", "#ffb700", "#ffaa00",
            "#90caf9", "#64b5f6", "#42a5f5", "#2196f3", "#1e88e5", "#1976d2"
        ];

        const colorScale = d3.scaleOrdinal(colors).domain(clubs);

        const OPACITY_NORMAL = 0.4;
        const OPACITY_SELECTED = 1;
        const LINEWIDTH_NORMAL = 2;
        const LINEWIDTH_SELECTED = 7;
        const DOTWIDTH_NORMAL = 4;
        const DOTWIDTH_SELECTED = 7;

        // Create line generator
        const line = d3.line()
            .x(d => xScale(d.year))
            .y(d => yScale(yValue(d)))
            .curve(d3.curveLinear);

        // Leave room for four-digit years even on the smallest charts.
        const yearAxis = () => d3.axisBottom(xScale)
            .ticks(Math.min(10, Math.floor(width / 50)))
            .tickFormat(d3.format("d"));

        // Add axes
        svg.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0,${height})`)
            .call(yearAxis());
        svg.append("g")
            .attr("class", "y-axis")
            .call(d3.axisLeft(yScale));

        // Add axis labels
        svg.append("text")
            .attr("class", "axis-label y-axis-label")
            .attr("transform", "rotate(-90)")
            .attr("y", 0 - margin.left)
            .attr("x", 0 - (height / 2))
            .attr("dy", "1em")
            .text("Points");

        // Draw lines
        const lines = svg.selectAll(".line")
            .data(dataByClub)
            .enter().append("path")
            .attr("class", "line")
            .attr("d", d => line(d.values))
            .attr("stroke", d => colorScale(d.club))
            .attr("stroke-width", LINEWIDTH_NORMAL)
            .attr("fill", "none")
            .attr("opacity", OPACITY_NORMAL)
            .style("cursor", "pointer");

        // Draw points
        const points = svg.selectAll(".dot-group")
            .data(dataByClub)
            .enter().append("g")
            .attr("class", "dot-group");

        points.selectAll(".dot")
            .data(d => d.values.map(v => ({ ...v, club: d.club })))
            .enter().append("circle")
            .attr("class", "dot")
            .attr("cx", d => xScale(d.year))
            .attr("cy", d => yScale(yValue(d)))
            .attr("r", DOTWIDTH_NORMAL)
            .attr("fill", d => colorScale(d.club))
            .attr("stroke", "#fff")
            .attr("stroke-width", 2)
            .style("cursor", "pointer");

        function toggleClub(club) {
            if (selectedClubs.has(club)) {
                selectedClubs.delete(club);
            } else {
                selectedClubs.add(club);
            }
            updateSelection();
        }

        function updateSelection() {
            // Update line styles and point sizes
            lines.attr("opacity", d => selectedClubs.has(d.club) ? OPACITY_SELECTED : OPACITY_NORMAL)
                .attr("stroke-width", d => selectedClubs.has(d.club) ? LINEWIDTH_SELECTED : LINEWIDTH_NORMAL);

            // Update point sizes
            points.selectAll(".dot")
                .attr("r", d => selectedClubs.has(d.club) ? DOTWIDTH_SELECTED : DOTWIDTH_NORMAL);

            // Reorder elements for proper layering: unselected first, then selected
            lines.filter(d => !selectedClubs.has(d.club)).raise();
            lines.filter(d => selectedClubs.has(d.club)).raise();
            points.filter(d => !selectedClubs.has(d.club)).raise();
            points.filter(d => selectedClubs.has(d.club)).raise();

            d3.selectAll(".club-button")
                .classed("selected", d => selectedClubs.has(d));
            updatePermanentTooltips();
        }

        function updatePermanentTooltips() {
            svg.selectAll(".permanent-tooltip").remove();

            selectedClubs.forEach(club => {
                const clubData = dataByClub.find(d => d.club === club);
                if (clubData && clubData.values.length > 0) {
                    const lastPoint = clubData.values[clubData.values.length - 1];
                    svg.append("text")
                        .attr("class", "permanent-tooltip")
                        .attr("x", xScale(lastPoint.year) + 10)
                        .attr("y", yScale(yValue(lastPoint)))
                        .attr("dy", "0.35em")
                        .style("font-size", "14px")
                        .style("font-weight", "bold")
                        .style("fill", "#333")
                        .text(club);
                }
            });
        }

        // Re-encode the y-axis when the "Normalized" toggle changes.
        function applyYEncoding() {
            yScale.domain([0, normalized ? 100 : d3.max(processedData, d => d.points)]);
            svg.select(".y-axis").call(d3.axisLeft(yScale));
            svg.select(".y-axis-label").text(normalized ? "% of winner" : "Points");
            lines.attr("d", d => line(d.values));
            points.selectAll(".dot").attr("cy", d => yScale(yValue(d)));
            updatePermanentTooltips();
        }

        // Add line interactions
        lines.on("mouseover", function (event, d) {
            tooltip.transition().duration(200).style("opacity", 0.9);
            tooltip.html(d.club)
                .style("left", (event.pageX + 10) + "px")
                .style("top", (event.pageY - 28) + "px");
        })
            .on("mouseout", function (event, d) {
                tooltip.transition().duration(500).style("opacity", 0);
            })
            .on("click", function (event, d) {
                event.stopPropagation();
                toggleClub(d.club);
            });

        // Add point interactions
        points.selectAll(".dot")
            .on("mouseover", function (event, d) {
                const rank = ranksByYear.get(d.year).get(d.club);
                const valueText = normalized
                    ? `${yValue(d).toFixed(1)}% of winner`
                    : `${d.points} Points`;
                tooltip.transition().duration(200).style("opacity", 0.9);
                tooltip.html(`${d.club}<br/>${d.year}: ${valueText} (Rank ${rank})`)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 28) + "px");
            })
            .on("mouseout", function (event, d) {
                tooltip.transition().duration(500).style("opacity", 0);
            })
            .on("click", function (event, d) {
                event.stopPropagation();
                toggleClub(d.club);
            });

        function resizeChart() {
            const newDimensions = getChartDimensions();
            width = newDimensions.width;
            height = newDimensions.height;

            // Update SVG dimensions
            d3.select("#chart svg")
                .attr("width", width + margin.left + margin.right)
                .attr("height", height + margin.top + margin.bottom)
                .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`);

            // Update scales
            xScale.range([0, width]);
            yScale.range([height, 0]);

            // Update axes
            svg.select(".x-axis")
                .attr("transform", `translate(0,${height})`)
                .call(yearAxis());
            svg.select(".y-axis")
                .call(d3.axisLeft(yScale));

            // Update axis labels
            svg.select(".y-axis-label")
                .attr("x", 0 - (height / 2));

            // Update lines
            lines.attr("d", d => line(d.values));

            // Update points
            points.selectAll(".dot")
                .attr("cx", d => xScale(d.year))
                .attr("cy", d => yScale(yValue(d)));

            // Update permanent tooltips
            updatePermanentTooltips();

            positionNormalizeToggle();
        }

        // Align the "Normalized" toggle with the left edge of the leftmost
        // button column. The grid is full-width but centers its fixed-width
        // columns, so we measure the first button itself (its position shifts
        // with the column count at each breakpoint).
        function positionNormalizeToggle() {
            const firstButton = document.querySelector(".club-button");
            const toggle = document.getElementById("normalize-toggle");
            const controls = document.getElementById("chart-controls");
            if (!firstButton || !toggle || !controls) return;
            const offset = firstButton.getBoundingClientRect().left
                - controls.getBoundingClientRect().left;
            toggle.style.left = offset + "px";
        }

        // Handle resize and orientation changes
        let resizeTimeout;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(resizeChart, 100);
        });

        // Create club buttons
        const controlsDiv = d3.select("#controls");
        const buttonGrid = controlsDiv.append("div")
            .attr("class", "button-grid");

        const buttons = buttonGrid.selectAll(".club-button")
            .data(clubs)
            .enter().append("button")
            .attr("class", "club-button")
            .style("background-color", d => colorScale(d))
            .text(d => clubLongNames.get(d))
            .on("click", function (event, d) {
                toggleClub(d);
            })
            .on("mouseover", function (event, d) {
                if (!selectedClubs.has(d)) {
                    d3.select(this).style("opacity", 0.8);
                }
            })
            .on("mouseout", function (event, d) {
                if (!selectedClubs.has(d)) {
                    d3.select(this).style("opacity", 1);
                }
            });

        d3.select("#clear-selection").on("click", function () {
            selectedClubs.clear();
            updateSelection();
            tooltip.transition().duration(500).style("opacity", 0);
        });

        // "Normalized" toggle: show points as a percentage of the year's winner.
        const normalizeBox = d3.select("#normalize-checkbox");
        normalized = normalizeBox.property("checked");  // sync if browser restored state
        normalizeBox.on("change", function () {
            normalized = this.checked;
            applyYEncoding();
        });
        applyYEncoding();

        positionNormalizeToggle();

        // Add handlers to dismiss tooltips on mobile.
        d3.select("#chart svg").on("click", function (event) {
            tooltip.transition().duration(300).style("opacity", 0);
        });
        d3.select("#chart svg").on("touchstart", function (event) {
            tooltip.transition().duration(300).style("opacity", 0);
        });
    });
}
