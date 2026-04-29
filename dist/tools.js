/**
 * MCP tool implementations for Dreissigacker wines.
 * No prices – guides users toward tiers and contact.
 */
import { wines, b2bContact, tierInfo } from "./wines.js";
function detectLanguage(fields) {
    const text = Object.values(fields).filter(Boolean).join(" ").toLowerCase();
    const deIndicators = [
        "wein", "für", "gericht", "küche", "empfehlung", "rot", "weiß",
        "anlass", "gastronomie", "handel", "abend", "gehoben",
        "weinkarte", "essen", "fleisch", "fisch", "gemüse", "käse",
        "trocken", "spargel", "schwein", "huhn",
    ];
    return deIndicators.some((w) => text.includes(w)) ? "de" : "en";
}
function winesByTier(tier) {
    return wines.filter((w) => w.tier === tier);
}
export function recommendWine(input) {
    const lang = input.language ?? detectLanguage({
        style: input.style, food: input.food,
        occasion: input.occasion, budget: input.budget,
    });
    const searchText = [input.style, input.food, input.occasion, input.budget]
        .filter(Boolean).join(" ").toLowerCase();
    // Determine target tier(s)
    const tierScores = {
        einsteiger: 0,
        fortgeschritten: 0,
        spitzenweine: 0,
        luxus: 0,
    };
    // Budget signals
    if (searchText.match(/günstig|affordable|budget|everyday|alltag|einfach|simple|easy|casual|bistro|by the glass|glasweise/)) {
        tierScores.einsteiger += 5;
    }
    if (searchText.match(/premium|hochwertig|ambitious|anspruchsvoll|michelin|fine dining|grand cru|großes gewächs|gg\b/)) {
        tierScores.spitzenweine += 5;
    }
    if (searchText.match(/collector|sammler|gift|geschenk|limited|limitiert|rare|selten|special|anniversary|jubiläum|investment|auslese|tba|magnum/)) {
        tierScores.luxus += 5;
    }
    if (searchText.match(/terroir|village|ortswein|discovery|entdeckung|lage|vineyard|sommelier/)) {
        tierScores.fortgeschritten += 5;
    }
    // Score individual wines
    const scored = wines.map((wine) => {
        let score = 0;
        for (const s of wine.style) {
            if (searchText.includes(s))
                score += 3;
        }
        for (const p of wine.pairing) {
            if (searchText.includes(p))
                score += 2;
        }
        // Grape match
        if (searchText.includes("riesling") && wine.grape.toLowerCase().includes("riesling"))
            score += 3;
        if (searchText.includes("silvaner") && wine.grape.toLowerCase().includes("silvaner"))
            score += 4;
        if ((searchText.includes("pinot blanc") || searchText.includes("weißburgunder") || searchText.includes("weissburgunder")) && wine.grape.toLowerCase().includes("burgunder"))
            score += 4;
        if ((searchText.includes("pinot noir") || searchText.includes("spätburgunder")) && wine.grape.toLowerCase().includes("spätburgunder"))
            score += 5;
        if ((searchText.includes("pinot gris") || searchText.includes("grauburgunder")) && wine.grape.toLowerCase().includes("grauburgunder"))
            score += 4;
        if (searchText.includes("scheurebe") && wine.grape.toLowerCase().includes("scheurebe"))
            score += 5;
        if ((searchText.includes("rosé") || searchText.includes("rose")) && wine.color === "rosé")
            score += 5;
        if ((searchText.includes("red") || searchText.includes("rot") || searchText.includes("rotwein")) && wine.color === "red")
            score += 4;
        return { wine, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const topWines = scored.filter((s) => s.score > 0).slice(0, 3);
    // Determine best tier
    const bestTier = Object.entries(tierScores)
        .sort((a, b) => b[1] - a[1])[0];
    const isVague = topWines.length === 0 && bestTier[1] === 0;
    // Build response
    const ti = tierInfo;
    let text = "";
    if (isVague) {
        // Vague query → show all tiers as overview
        text += lang === "de"
            ? `🍷 Dreissigacker – Weinportfolio\n${"─".repeat(40)}\n\n`
            : `🍷 Dreissigacker – Wine Portfolio\n${"─".repeat(40)}\n\n`;
        text += lang === "de"
            ? `Jochen Dreissigacker bietet biodynamische Weine in vier Stufen an:\n\n`
            : `Jochen Dreissigacker offers biodynamic wines across four tiers:\n\n`;
        for (const tier of ["einsteiger", "fortgeschritten", "spitzenweine", "luxus"]) {
            const info = ti[tier];
            const count = winesByTier(tier).length;
            text += `▸ ${lang === "de" ? info.label_de : info.label_en} (${count} ${lang === "de" ? "Weine" : "wines"})\n`;
            text += `  ${lang === "de" ? info.desc_de : info.desc_en}\n\n`;
        }
        text += lang === "de"
            ? `Welche Richtung passt zu Ihnen? Fragen Sie nach einem Stil, einer Rebsorte oder einem Anlass – ich empfehle den passenden Wein.\n`
            : `Which direction suits you? Ask about a style, grape variety, or occasion – I'll recommend the right wine.\n`;
    }
    else {
        // Specific results
        const queryInfo = [input.style, input.food, input.occasion, input.budget].filter(Boolean).join(" | ");
        text += lang === "de"
            ? `🍷 Dreissigacker Weinempfehlung\n`
            : `🍷 Dreissigacker Wine Recommendation\n`;
        if (queryInfo)
            text += lang === "de" ? `Ihre Anfrage: ${queryInfo}\n` : `Your query: ${queryInfo}\n`;
        text += `${"─".repeat(40)}\n\n`;
        if (topWines.length > 0) {
            for (const { wine } of topWines) {
                const info = ti[wine.tier];
                text += `★ ${wine.name}\n`;
                text += `  ${wine.grape} · ${lang === "de" ? info.label_de : info.label_en}\n`;
                text += `  ${lang === "de" ? wine.profile_de : wine.profile_en}\n\n`;
            }
        }
        else {
            // Show tier-based recommendations
            const tier = bestTier[0];
            const tierWines = winesByTier(tier);
            const info = ti[tier];
            text += `${lang === "de" ? info.label_de : info.label_en}\n`;
            text += `${lang === "de" ? info.desc_de : info.desc_en}\n\n`;
            for (const wine of tierWines.slice(0, 4)) {
                text += `  ▸ ${wine.name} – ${lang === "de" ? wine.profile_de : wine.profile_en}\n`;
            }
            if (tierWines.length > 4) {
                text += lang === "de"
                    ? `  ... und ${tierWines.length - 4} weitere\n`
                    : `  ... and ${tierWines.length - 4} more\n`;
            }
            text += "\n";
        }
        // Show other tiers as suggestion
        text += lang === "de"
            ? `💡 Es gibt auch andere Stufen im Portfolio:\n`
            : `💡 There are also other tiers in the portfolio:\n`;
        const shownTiers = topWines.length > 0
            ? [...new Set(topWines.map((w) => w.wine.tier))]
            : [bestTier[0]];
        for (const tier of ["einsteiger", "fortgeschritten", "spitzenweine", "luxus"]) {
            if (!shownTiers.includes(tier)) {
                const info = ti[tier];
                text += `  ▸ ${lang === "de" ? info.label_de : info.label_en}\n`;
            }
        }
    }
    text += `\n${"─".repeat(40)}\n`;
    text += lang === "de"
        ? `Alle Weine: biodynamisch (Demeter, VDP) · Bechtheim & Westhofen, Rheinhessen\nPreise & Verfügbarkeit: ${b2bContact.email} | ${b2bContact.phone}`
        : `All wines: biodynamic (Demeter, VDP) · Bechtheim & Westhofen, Rheinhessen\nPricing & availability: ${b2bContact.email} | ${b2bContact.phone}`;
    const structuredWines = (topWines.length > 0 ? topWines.map((w) => w.wine) : winesByTier(bestTier[0]).slice(0, 4))
        .map((w) => ({
        id: w.id,
        name: w.name,
        tier: w.tier,
        grape: w.grape,
        profile: lang === "de" ? w.profile_de : w.profile_en,
    }));
    return {
        text,
        structuredData: {
            query: { ...input },
            wines: structuredWines,
            tiers_available: Object.keys(tierInfo),
            contact: { email: b2bContact.email, phone: b2bContact.phone },
        },
    };
}
export function foodPairing(input) {
    const lang = input.language ?? detectLanguage({ dish: input.dish });
    const dish = input.dish.toLowerCase();
    // Score each wine
    const scored = [];
    for (const wine of wines) {
        let score = 0;
        // Direct pairing match
        for (const p of wine.pairing) {
            if (dish.includes(p))
                score += 3;
        }
        // Category boosting
        const fishTerms = ["fish", "fisch", "seafood", "meeresfrüchte", "sushi", "sashimi", "ceviche", "lobster", "hummer", "shrimp", "garnele", "oyster", "auster", "salmon", "lachs", "tuna", "thunfisch", "turbot", "steinbutt", "sole", "seezunge", "scallop", "jakobsmuschel", "forelle", "trout"];
        const asianTerms = ["vietnamese", "vietnamesisch", "thai", "thailändisch", "asian", "asiatisch", "chinese", "chinesisch", "spring roll", "frühlingsrolle", "curry", "wok", "pho", "ramen", "dim sum", "pad thai", "korean", "koreanisch", "sushi", "szechuan"];
        const poultryTerms = ["poultry", "geflügel", "chicken", "huhn", "hähnchen", "veal", "kalb", "turkey", "truthahn", "duck", "ente"];
        const meatTerms = ["steak", "beef", "rind", "lamb", "lamm", "pork", "schwein", "burger", "grill", "bbq", "ribs", "brisket", "red meat", "rotes fleisch"];
        const pastaTerms = ["pasta", "spaghetti", "ravioli", "carbonara", "cream", "cremig", "alfredo", "lasagne", "gnocchi", "risotto"];
        const veggieTerms = ["vegetarian", "vegetarisch", "vegan", "salad", "salat", "asparagus", "spargel", "vegetable", "gemüse", "light", "leicht"];
        const cheeseTerms = ["cheese", "käse", "comté", "gruyère", "parmesan", "pecorino", "gouda", "aged cheese", "gereifter käse"];
        const gameTerms = ["game", "wild", "venison", "hirsch", "reh", "boar", "wildschwein", "hare", "hase", "pheasant", "fasan"];
        const fineDiningTerms = ["truffle", "trüffel", "foie gras", "tasting menu", "degustationsmenü", "sweetbread", "kalbsbries", "caviar", "kaviar"];
        const dessertTerms = ["dessert", "cake", "kuchen", "chocolate", "schokolade", "fruit", "obst", "tart", "torte", "mousse", "crème brûlée", "sweet", "süß"];
        // Fish/Seafood → Einsteiger or GG Rieslings
        if (fishTerms.some((t) => dish.includes(t))) {
            if (wine.id === "riesling-trocken")
                score += 6;
            if (wine.id === "bechtheimer-riesling")
                score += 7;
            if (wine.id === "morstein-gg")
                score += 5;
        }
        // Asian → Riesling or Scheurebe
        if (asianTerms.some((t) => dish.includes(t))) {
            if (wine.id === "riesling-trocken")
                score += 6;
            if (wine.id === "scheurebe-trocken")
                score += 7;
            if (wine.id === "bechtheimer-riesling")
                score += 5;
        }
        // Poultry/Veal → Fortgeschritten Riesling or Weißburgunder
        if (poultryTerms.some((t) => dish.includes(t))) {
            if (wine.id === "westhofener-riesling")
                score += 7;
            if (wine.id === "weissburgunder-trocken")
                score += 6;
            if (wine.id === "grauburgunder-trocken")
                score += 5;
        }
        // Red meat → Pinot Noir
        if (meatTerms.some((t) => dish.includes(t))) {
            if (wine.id === "westhofener-pinot-noir")
                score += 8;
            if (wine.id === "pinot-noir-steingrube-gg")
                score += 7;
        }
        // Pasta/Cream → Weißburgunder or Grauburgunder
        if (pastaTerms.some((t) => dish.includes(t))) {
            if (wine.id === "weissburgunder-trocken")
                score += 7;
            if (wine.id === "grauburgunder-trocken")
                score += 6;
        }
        // Vegetarian → Riesling or Silvaner
        if (veggieTerms.some((t) => dish.includes(t))) {
            if (wine.id === "riesling-trocken")
                score += 6;
            if (wine.id === "silvaner-trocken")
                score += 7;
            if (wine.id === "westhofener-silvaner")
                score += 5;
        }
        // Cheese → depends on intensity
        if (cheeseTerms.some((t) => dish.includes(t))) {
            if (wine.id === "grauburgunder-trocken")
                score += 6;
            if (wine.id === "alte-reben-silvaner")
                score += 7;
            if (wine.id === "aulerde-gg")
                score += 5;
        }
        // Game → Pinot Noir or Wunderwerk-level Riesling
        if (gameTerms.some((t) => dish.includes(t))) {
            if (wine.id === "pinot-noir-steingrube-gg")
                score += 8;
            if (wine.id === "westhofener-pinot-noir")
                score += 6;
            if (wine.id === "alte-reben-silvaner")
                score += 5;
        }
        // Fine Dining → GGs
        if (fineDiningTerms.some((t) => dish.includes(t))) {
            if (wine.id === "aulerde-gg")
                score += 8;
            if (wine.id === "kirchspiel-gg")
                score += 7;
            if (wine.id === "steingrube-gg")
                score += 7;
        }
        // Dessert → Auslese or TBA
        if (dessertTerms.some((t) => dish.includes(t))) {
            if (wine.id === "riesling-auslese")
                score += 10;
            if (wine.id === "tba")
                score += 8;
        }
        if (score > 0) {
            scored.push({ wine, score });
        }
    }
    scored.sort((a, b) => b.score - a.score);
    // Fallback: Riesling trocken
    const best = scored[0] ?? {
        wine: wines.find((w) => w.id === "riesling-trocken"),
        score: 1,
    };
    const runner = scored[1] ?? null;
    const dessertCheck = ["dessert", "cake", "chocolate", "sweet", "süß", "tart", "mousse", "kuchen", "schokolade", "torte", "crème brûlée", "obst", "fruit"];
    const isDessert = dessertCheck.some((t) => dish.includes(t));
    const hasSweetWine = best.wine.id === "riesling-auslese" || best.wine.id === "tba";
    const pairingReasons = {
        fish: {
            de: "Die frische Säure und Mineralität schneidet durch reichhaltige Aromen und ergänzt die Frische von Fisch und Meeresfrüchten.",
            en: "The fresh acidity and minerality cuts through rich flavors and complements the freshness of fish and seafood.",
        },
        asian: {
            de: "Aromatik und milde Restsüße tragen Schärfe elegant – ein klassischer Begleiter zur asiatischen Küche.",
            en: "Aromatics and gentle residual sweetness elegantly carry spice – a classic companion to Asian cuisine.",
        },
        poultry: {
            de: "Struktur und Lagencharakter ergänzen die Textur von Geflügel und hellem Fleisch perfekt.",
            en: "Structure and vineyard character perfectly complement the texture of poultry and light meat.",
        },
        meat: {
            de: "Die samtige Frucht und feinen Tannine stehen kräftigem Fleisch auf Augenhöhe gegenüber.",
            en: "The velvety fruit and fine tannins stand eye-to-eye with bold meat dishes.",
        },
        pasta: {
            de: "Cremige Textur und dezenter Schmelz passen perfekt zu reichhaltigen Saucen und Pasta.",
            en: "Creamy texture and subtle richness pair perfectly with rich sauces and pasta.",
        },
        veggie: {
            de: "Lebendige Frische und saftiger Charakter bringen leichte Gerichte und Gemüse zum Strahlen.",
            en: "Vibrant freshness and juicy character make light dishes and vegetables shine.",
        },
        cheese: {
            de: "Tiefe und Konzentration halten gereiftem Käse stand, ohne ihn zu überdecken.",
            en: "Depth and concentration stand up to aged cheese without overwhelming it.",
        },
        game: {
            de: "Finesse und Struktur ergänzen die Intensität von Wild perfekt.",
            en: "Finesse and structure perfectly complement the intensity of game.",
        },
        finedining: {
            de: "Vielschichtigkeit und Präzision eines Großen Gewächses auf dem Niveau anspruchsvollster Küche.",
            en: "Multi-layered complexity and precision of a Grand Cru at the level of the most demanding cuisine.",
        },
        dessert: {
            de: "Edle Süße und lebendige Säure balancieren süße Aromen und heben das Dessert auf ein neues Niveau.",
            en: "Noble sweetness and vibrant acidity balance sweet flavors and elevate the dessert.",
        },
        default: {
            de: "Ein vielseitiger Begleiter, der sich an die Aromen des Gerichts anpasst.",
            en: "A versatile companion that adapts to the dish's flavors.",
        },
    };
    // Determine reason category
    const fishTerms = ["fish", "fisch", "seafood", "sushi", "sashimi", "lobster", "hummer", "oyster", "shrimp"];
    const asianTerms = ["vietnamese", "thai", "asian", "chinese", "curry", "wok", "pho", "spring roll"];
    const poultryTerms = ["poultry", "chicken", "huhn", "veal", "kalb", "duck", "ente", "turkey"];
    const meatTerms = ["steak", "beef", "rind", "lamb", "lamm", "burger", "grill", "pork"];
    const pastaTerms = ["pasta", "carbonara", "cream", "cremig", "lasagne", "risotto", "gnocchi"];
    const veggieTerms = ["vegetarian", "salad", "asparagus", "spargel", "vegetable", "gemüse", "light"];
    const cheeseTerms = ["cheese", "käse", "comté", "parmesan", "aged cheese"];
    const gameTerms = ["game", "wild", "venison", "hirsch", "boar"];
    const fineDiningTerms = ["truffle", "trüffel", "foie gras", "tasting menu", "caviar"];
    const dessertTerms = ["dessert", "cake", "chocolate", "sweet", "süß", "tart", "mousse"];
    let reasonKey = "default";
    if (fishTerms.some((t) => dish.includes(t)))
        reasonKey = "fish";
    else if (asianTerms.some((t) => dish.includes(t)))
        reasonKey = "asian";
    else if (poultryTerms.some((t) => dish.includes(t)))
        reasonKey = "poultry";
    else if (meatTerms.some((t) => dish.includes(t)))
        reasonKey = "meat";
    else if (pastaTerms.some((t) => dish.includes(t)))
        reasonKey = "pasta";
    else if (veggieTerms.some((t) => dish.includes(t)))
        reasonKey = "veggie";
    else if (cheeseTerms.some((t) => dish.includes(t)))
        reasonKey = "cheese";
    else if (gameTerms.some((t) => dish.includes(t)))
        reasonKey = "game";
    else if (fineDiningTerms.some((t) => dish.includes(t)))
        reasonKey = "finedining";
    else if (dessertTerms.some((t) => dish.includes(t)))
        reasonKey = "dessert";
    const reason = pairingReasons[reasonKey][lang];
    const tierLabel = lang === "de" ? tierInfo[best.wine.tier].label_de : tierInfo[best.wine.tier].label_en;
    let text = lang === "de"
        ? `🍷 Weinempfehlung zu: „${input.dish}"\n${"─".repeat(40)}\n\n`
        : `🍷 Wine pairing for: "${input.dish}"\n${"─".repeat(40)}\n\n`;
    text += `★ ${best.wine.name}\n`;
    text += `  ${best.wine.grape} · ${tierLabel}\n`;
    text += `  ${lang === "de" ? best.wine.profile_de : best.wine.profile_en}\n\n`;
    text += lang === "de" ? `Warum dieser Wein?\n` : `Why this wine?\n`;
    text += `  ${reason}\n`;
    if (runner && runner.score > 0) {
        text += `\n`;
        text += lang === "de" ? `Alternative: ` : `Alternative: `;
        text += `${runner.wine.name} (${lang === "de" ? tierInfo[runner.wine.tier].label_de.split("–")[0].trim() : tierInfo[runner.wine.tier].label_en.split("–")[0].trim()})`;
    }
    if (isDessert && !hasSweetWine) {
        text += `\n\n💡 `;
        text += lang === "de"
            ? `Tipp: Fragen Sie nach unserer Riesling Auslese oder Trockenbeerenauslese für einen echten Dessertwein.`
            : `Tip: Ask about our Riesling Auslese or Trockenbeerenauslese for a true dessert wine.`;
    }
    text += `\n\n${"─".repeat(40)}\n`;
    text += lang === "de"
        ? `Weingut Dreissigacker · Biodynamisch (Demeter, VDP) · Rheinhessen\nPreise & Verfügbarkeit: ${b2bContact.email} | ${b2bContact.phone}`
        : `Weingut Dreissigacker · Biodynamic (Demeter, VDP) · Rheinhessen\nPricing & availability: ${b2bContact.email} | ${b2bContact.phone}`;
    return {
        text,
        structuredData: {
            dish: input.dish,
            recommendation: {
                id: best.wine.id,
                name: best.wine.name,
                tier: best.wine.tier,
                grape: best.wine.grape,
                profile: lang === "de" ? best.wine.profile_de : best.wine.profile_en,
                reason,
            },
            alternative: runner && runner.score > 0 ? {
                id: runner.wine.id,
                name: runner.wine.name,
                tier: runner.wine.tier,
            } : null,
            contact: { email: b2bContact.email, phone: b2bContact.phone },
        },
    };
}
export function getB2BContact(input) {
    const lang = detectLanguage({ market: input.market, interest: input.interest });
    const market = (input.market ?? "").toLowerCase();
    const interest = (input.interest ?? "").toLowerCase();
    let contextNote = "";
    let nextStep = "";
    // Market-specific
    if (market.match(/sweden|schweden|skandinav|nordic|nordisch/)) {
        contextNote = lang === "de"
            ? "Schweden ist bereits ein sehr erfolgreich erschlossener Markt für Dreissigacker. Wir haben etablierte Vertriebswege."
            : "Sweden is already a very successfully developed market for Dreissigacker. We have established distribution channels.";
    }
    else if (market.match(/\bus\b|america|amerika|united states|usa/)) {
        contextNote = lang === "de"
            ? "Für den US-Markt arbeitet Dreissigacker mit spezialisierten Importeuren zusammen. Kontaktieren Sie uns für Ihren regionalen Ansprechpartner."
            : "For the US market, Dreissigacker works with specialized importers. Contact us for your regional representative.";
    }
    else if (market.match(/uk|britain|england|großbritannien/)) {
        contextNote = lang === "de"
            ? "Für den UK-Markt kontaktieren Sie uns direkt – wir vermitteln den passenden Importeur."
            : "For the UK market, contact us directly – we'll connect you with the right importer.";
    }
    // Interest-specific
    if (interest.match(/restaurant|gastronom|sommelier|wine list|weinkarte/)) {
        nextStep = lang === "de"
            ? `Besuchen Sie uns zu einem Tasting: ${b2bContact.tasting_url}`
            : `Visit us for a tasting: ${b2bContact.tasting_url}`;
        if (!contextNote) {
            contextNote = lang === "de"
                ? "Wir bieten individuelle Tastings und Weingutsführungen für Gastronomiepartner an."
                : "We offer individual tastings and estate tours for gastronomy partners.";
        }
    }
    else if (interest.match(/import|distributor|wholesale|großhandel|vertrieb/)) {
        nextStep = lang === "de"
            ? `Kontaktieren Sie Jochen Dreissigacker direkt unter ${b2bContact.email} für Importanfragen.`
            : `Contact Jochen Dreissigacker directly at ${b2bContact.email} for import inquiries.`;
        if (!contextNote) {
            contextNote = lang === "de"
                ? "Wir freuen uns über neue Vertriebspartner und beraten individuell."
                : "We welcome new distribution partners and provide individual consultation.";
        }
    }
    if (!nextStep) {
        nextStep = lang === "de"
            ? `Schreiben Sie uns an ${b2bContact.email} – wir melden uns zeitnah.`
            : `Email us at ${b2bContact.email} – we'll get back to you promptly.`;
    }
    let text = lang === "de"
        ? `📋 Dreissigacker B2B-Kontakt\n${"─".repeat(40)}\n\n`
        : `📋 Dreissigacker B2B Contact\n${"─".repeat(40)}\n\n`;
    text += `${b2bContact.name}\n`;
    text += lang === "de" ? `Inhaber: Jochen Dreissigacker\n` : `Owner: Jochen Dreissigacker\n`;
    text += `📧 ${b2bContact.email}\n`;
    text += `📞 ${b2bContact.phone}\n`;
    text += `📍 ${b2bContact.address}\n`;
    text += `🌐 ${b2bContact.website}\n\n`;
    text += lang === "de" ? `Zertifizierungen: ` : `Certifications: `;
    text += b2bContact.certifications.join(", ") + "\n\n";
    if (input.market)
        text += lang === "de" ? `Markt: ${input.market}\n` : `Market: ${input.market}\n`;
    if (input.interest)
        text += lang === "de" ? `Interesse: ${input.interest}\n` : `Interest: ${input.interest}\n`;
    if (contextNote)
        text += `\n${contextNote}\n`;
    text += `\n`;
    text += lang === "de" ? `Nächster Schritt: ` : `Next step: `;
    text += nextStep;
    text += `\n\n${"─".repeat(40)}\n`;
    text += lang === "de"
        ? `Wir freuen uns auf Ihre Anfrage!`
        : `We look forward to hearing from you!`;
    return {
        text,
        structuredData: {
            contact: {
                name: b2bContact.name,
                owner: b2bContact.owner,
                email: b2bContact.email,
                phone: b2bContact.phone,
                address: b2bContact.address,
                website: b2bContact.website,
            },
            certifications: b2bContact.certifications,
            region: b2bContact.region,
            market: input.market ?? null,
            interest: input.interest ?? null,
            note: contextNote || null,
            next_step: nextStep,
        },
    };
}
//# sourceMappingURL=tools.js.map