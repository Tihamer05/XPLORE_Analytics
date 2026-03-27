const darkThemeConfig = {
    background: "transparent",
    title: { color: "#f8fafc", font: "Inter" },
    axis: {
        domainColor: "#3f3f46",
        gridColor: "#27272a",
        gridDash: [4, 4],
        tickColor: "#3f3f46",
        labelColor: "#a1a1aa",
        titleColor: "#d4d4d8",
        labelFont: "Inter",
        titleFont: "Inter"
    },
    view: { stroke: "transparent" },
    legend: {
        labelColor: "#a1a1aa",
        titleColor: "#d4d4d8",
        labelFont: "Inter",
        titleFont: "Inter",
        orient: "right"
    },
    text: { font: "Inter", fill: "#f8fafc" }
};

const vibrantPalette = ["#38bdf8", "#818cf8", "#c084fc", "#e879f9", "#2dd4bf", "#fbbf24", "#f43f5e"];
const hoverInteraction = [
    {
        name: "hover",
        select: { type: "point", on: "mouseover", clear: "mouseout" }
    }
];

let rawData = [];

function init() {
    fetch('xplore_survey_data_lists.json')
        .then(res => res.json())
        .then(data => {
            rawData = data;
            document.getElementById('genderFilter').addEventListener('change', () => {
                renderDashboard();
            });
            renderDashboard();
        })
        .catch(e => {
            console.error("Failed to load data", e);
            document.querySelector('.dashboard-grid').innerHTML = `<p style="color:red;">Hiba az adatfájl betöltése közben. Bizonyosodj meg róla, hogy helyi szerveren fut az oldal (pl. Live Server).</p>`;
        });
}

function renderDashboard() {
    const filterVal = document.getElementById('genderFilter').value;
    
    let filteredData = rawData;
    if (filterVal !== "All") {
        if (filterVal === "Nem szeretném megadni") {
             filteredData = rawData.filter(d => !d.Gender || d.Gender === "Nem szeretném megadni" || d.Gender === "Egyéb");
        } else {
             filteredData = rawData.filter(d => d.Gender === filterVal);
        }
    }

    // Initialize Aggregations
    const ageCounts = {};
    const spendingCounts = {};
    const platformCounts = {};
    const taskRatingCounts = {};
    const motivationCounts = {};
    const gameModeCounts = {};

    const platformKeywords = [
        { kw: "Google Maps", label: "Google Maps" },
        { kw: "TikTok", label: "TikTok" },
        { kw: "Facebook", label: "Facebook" },
        { kw: "Instagram", label: "Instagram" },
        { kw: "Google kereső", label: "Google Search" },
        { kw: "Mesterséges Inteligencia", label: "AI Tools" },
        { kw: "Sehol", label: "Word of Mouth / None" }
    ];

    const motivationKeywords = [
        { kw: "jutalmak", label: "Kuponok/Jutalmak" },
        { kw: "játékélmény", label: "Játék / Versengés" },
        { kw: "unaloműzés", label: "Kimozdulás" },
        { kw: "kincsei", label: "Felfedezés / Történelem" }
    ];

    filteredData.forEach(row => {
        // Age
        let age = row.Age || "Ismeretlen";
        if (age.includes("36") || age.includes("felette")) age = "36+";
        if (age.includes("Nem szeretn")) age = "N/A";
        ageCounts[age] = (ageCounts[age] || 0) + 1;

        // Spending
        let spending = row.Spending ? row.Spending.toLowerCase() : "";
        let spendCategory = "Ismeretlen";
        if (spending.includes("egyikre sem")) spendCategory = "Kizárólag Ingyenes";
        else if (spending.includes("kozmetikai")) spendCategory = "Kozmetikai Elemek";
        else if (spending.includes("előnyökre")) spendCategory = "Játékbeli Előnyök";
        else if (spending.includes("mindkettőre")) spendCategory = "Mindkettőre Költene";
        spendingCounts[spendCategory] = (spendingCounts[spendCategory] || 0) + 1;

        // Platforms
        if (row.Platforms && Array.isArray(row.Platforms)) {
            let fullString = row.Platforms.join(", ");
            let foundAny = false;
            platformKeywords.forEach(p => {
                if (fullString.includes(p.kw)) {
                    platformCounts[p.label] = (platformCounts[p.label] || 0) + 1;
                    foundAny = true;
                }
            });
            if (!foundAny) platformCounts["Egyéb"] = (platformCounts["Egyéb"] || 0) + 1;
        }

        // Motivations
        if (row.Motivation && Array.isArray(row.Motivation)) {
            let fullString = row.Motivation.join(" ").toLowerCase();
            let foundAny = false;
            motivationKeywords.forEach(m => {
                if (fullString.includes(m.kw)) {
                    motivationCounts[m.label] = (motivationCounts[m.label] || 0) + 1;
                    foundAny = true;
                }
            });
            if (!foundAny) motivationCounts["Egyéb"] = (motivationCounts["Egyéb"] || 0) + 1;
        }

        // Tasks Distribution
        const tasksTarget = [
            { key: "Task_Photo", name: "Fotózás/Képkeresés" },
            { key: "Task_Quiz", name: "Kvíz/Történelem" },
            { key: "Task_Puzzle", name: "Logikai Puzzle" },
            { key: "Task_Timed", name: "Időre menő" }
        ];

        tasksTarget.forEach(t => {
            let valStr = row[t.key];
            if (valStr) {
                let firstVote = valStr.split(',')[0].trim();
                if(firstVote) {
                    let key = `${t.name}|${firstVote}`;
                    taskRatingCounts[key] = (taskRatingCounts[key] || 0) + 1;
                }
            }
        });

        // Game Modes
        if (row.GameModes && Array.isArray(row.GameModes)) {
            let modeStr = row.GameModes.join(", ");
            if (modeStr.includes("Gasztro")) gameModeCounts["Gasztro / Étterem"] = (gameModeCounts["Gasztro / Étterem"] || 0) + 1;
            if (modeStr.includes("Kulturális")) gameModeCounts["Kulturális / Történelmi"] = (gameModeCounts["Kulturális / Történelmi"] || 0) + 1;
            if (modeStr.includes("Randi")) gameModeCounts["Randi Mód"] = (gameModeCounts["Randi Mód"] || 0) + 1;
            if (modeStr.includes("Éjszakai")) gameModeCounts["Éjszakai / Bulvár"] = (gameModeCounts["Éjszakai / Bulvár"] || 0) + 1;
            if (modeStr.includes("Családi")) gameModeCounts["Családi / Gyerekbarát"] = (gameModeCounts["Családi / Gyerekbarát"] || 0) + 1;
        }
    });

    const mapToArray = (obj, keyStr, valStr) => Object.entries(obj).map(([k, v]) => ({ [keyStr]: k, [valStr]: v }));

    const ageData = mapToArray(ageCounts, "Age", "Count").sort((a,b) => {
        const order = ["18 - 25", "26 - 35", "36+", "N/A", "Ismeretlen"];
        let aIdx = order.indexOf(a.Age);
        let bIdx = order.indexOf(b.Age);
        return (aIdx > -1 ? aIdx : 99) - (bIdx > -1 ? bIdx : 99);
    });
    
    // Sort Platforms gracefully
    const platformData = mapToArray(platformCounts, "Platform", "Mentions").sort((a,b) => b.Mentions - a.Mentions);
    const spendingData = mapToArray(spendingCounts, "Preference", "Count").filter(x => x.Count > 0);
    const gameModeData = mapToArray(gameModeCounts, "Mode", "Count").sort((a,b) => b.Count - a.Count);
    const motivationData = mapToArray(motivationCounts, "Motivation", "Count").sort((a,b) => b.Count - a.Count);

    const taskHeatmapData = Object.entries(taskRatingCounts).map(([k, v]) => {
        let parts = k.split('|');
        return { Task: parts[0], Rating: parts[1], Count: v };
    });

    renderCharts(ageData, platformData, spendingData, motivationData, taskHeatmapData, gameModeData);
}

function renderCharts(ageData, platformData, spendingData, motivationData, taskHeatmapData, gameModeData) {
    // 1. Age
    const ageSpec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: { values: ageData },
        params: hoverInteraction,
        mark: { type: "bar", cornerRadiusEnd: 6 },
        encoding: {
            x: { field: "Age", type: "nominal", axis: { labelAngle: 0 }, sort: null, title: null },
            y: { field: "Count", type: "quantitative", title: "Szavazatok száma" },
            color: { 
                field: "Age", type: "nominal", scale: { range: vibrantPalette }, legend: null 
            },
            opacity: { condition: { param: "hover", empty: false, value: 1 }, value: 0.7 },
            tooltip: [{field: "Age", type: "nominal"}, {field: "Count", type: "quantitative"}]
        },
        config: darkThemeConfig,
        width: "container", height: 300
    };

    // 2. Platform
    const platformSpec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: { values: platformData },
        params: hoverInteraction,
        mark: { type: "bar", cornerRadiusEnd: 6 },
        encoding: {
            y: { field: "Platform", type: "nominal", sort: "-x", title: null, axis: { labelLimit: 150 } },
            x: { field: "Mentions", type: "quantitative", title: "Említések száma" },
            color: { 
                field: "Platform", type: "nominal", scale: { range: vibrantPalette.slice(1).concat(vibrantPalette[0]) }, legend: null
            },
            opacity: { condition: { param: "hover", empty: false, value: 1 }, value: 0.7 },
            tooltip: [{field: "Platform", type: "nominal"}, {field: "Mentions", type: "quantitative"}]
        },
        config: darkThemeConfig,
        width: "container", height: 300
    };

    // 3. Spending
    const spendingSpec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: { values: spendingData },
        params: hoverInteraction,
        mark: { type: "arc", innerRadius: 65, stroke: "#18181b", strokeWidth: 3 },
        encoding: {
            theta: { field: "Count", type: "quantitative" },
            color: { 
                field: "Preference", type: "nominal", 
                scale: { range: [vibrantPalette[4], vibrantPalette[0], vibrantPalette[2], vibrantPalette[6]] },
                legend: { orient: "bottom", columnPadding: 10, symbolType: "circle" } 
            },
            opacity: { condition: { param: "hover", empty: false, value: 1 }, value: 0.8 },
            tooltip: [{field: "Preference", type: "nominal"}, {field: "Count", type: "quantitative"}],
        },
        config: darkThemeConfig,
        width: "container", height: 280
    };

    // 3.5 Motivation Nightingale Chart
    const motivationSpec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: { values: motivationData },
        params: hoverInteraction,
        mark: { type: "arc", innerRadius: 20, stroke: "#18181b", strokeWidth: 2 },
        encoding: {
            theta: { field: "Motivation", type: "nominal" },
            radius: { field: "Count", type: "quantitative", scale: { type: "sqrt", zero: true, rangeMin: 20 } },
            color: { 
                field: "Motivation", 
                type: "nominal", 
                scale: { range: vibrantPalette },
                legend: { orient: "bottom", columnPadding: 10, symbolType: "circle", title: null }
            },
            opacity: { condition: { param: "hover", empty: false, value: 1 }, value: 0.85 },
            tooltip: [{field: "Motivation", type: "nominal"}, {field: "Count", type: "quantitative"}]
        },
        config: darkThemeConfig,
        width: "container", height: 280
    };

    // 4. Task Distribution
    const RATING_ORDER = ["Egyáltalán nem élvezetes", "Kevéssé élvezetes", "Közepesen élvezetes", "Élvezetes", "Nagyon élvezetes"];
    const taskDistSpec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: { values: taskHeatmapData },
        params: hoverInteraction,
        mark: { type: "bar", cornerRadius: 4 },
        encoding: {
            y: { field: "Task", type: "nominal", title: null, axis: { labelPadding: 10 } },
            x: { 
                field: "Count", 
                type: "quantitative", 
                stack: "normalize", 
                title: "Arány (%)",
                axis: { format: "%" }
            },
            color: { 
                field: "Rating", 
                type: "nominal", 
                sort: RATING_ORDER,
                scale: { 
                    domain: RATING_ORDER, 
                    range: ["#f43f5e", "#fb923c", "#fbbf24", "#38bdf8", "#818cf8"] 
                },
                legend: { title: "Értékelés", orient: "top", columns: 5 }
            },
            opacity: { condition: { param: "hover", empty: false, value: 1 }, value: 0.8 },
            tooltip: [
                {field: "Task", type: "nominal"}, 
                {field: "Rating", type: "nominal"}, 
                {field: "Count", type: "quantitative"}
            ]
        },
        config: darkThemeConfig,
        width: "container", height: 240
    };

    // 5. Game Modes
    const modeSpec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        data: { values: gameModeData },
        params: hoverInteraction,
        mark: { type: "bar", cornerRadiusEnd: 8, height: {"band": 0.6} },
        encoding: {
            x: { field: "Count", type: "quantitative", title: "Szavazatok" },
            y: { field: "Mode", type: "nominal", sort: "-x", title: null, axis: { labelFontSize: 13, labelPadding: 10 } },
            color: {
                field: "Count", type: "quantitative", scale: { range: ["#818cf8", "#38bdf8", "#e879f9"] }, legend: null
            },
            opacity: { condition: { param: "hover", empty: false, value: 1 }, value: 0.7 },
            tooltip: [{field: "Mode", type: "nominal"}, {field: "Count", type: "quantitative"}]
        },
        config: darkThemeConfig,
        width: "container", height: 280
    };

    vegaEmbed('#ageChart', ageSpec, { actions: false });
    vegaEmbed('#platformChart', platformSpec, { actions: false });
    vegaEmbed('#spendingChart', spendingSpec, { actions: false });
    vegaEmbed('#motivationChart', motivationSpec, { actions: false });
    vegaEmbed('#taskHeatmap', taskDistSpec, { actions: false });
    vegaEmbed('#gameModeChart', modeSpec, { actions: false });
}

// Boot up
init();
