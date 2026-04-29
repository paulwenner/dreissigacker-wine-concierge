/**
 * Dreissigacker MCP Server
 *
 * Streamable HTTP transport for remote deployment.
 * Provides wine recommendations, food pairings, and B2B contact
 * for Weingut Dreissigacker (Bechtheim, Rheinhessen).
 */
import express from "express";
import rateLimit from "express-rate-limit";
import { McpServer, WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server";
import { z } from "zod";
import { recommendWine, foodPairing, getB2BContact } from "./tools.js";
const PORT = parseInt(process.env.PORT ?? "3000", 10);
// ── Tool registration (single source of truth) ──
function registerTools(server) {
    server.registerTool("dreissigacker_recommend_wine", {
        description: "Recommend Dreissigacker wines based on style, food pairing, occasion, or budget. " +
            "Returns matching wines from the portfolio across 4 tiers (Entry to Grand Cru). " +
            "Empfiehlt Dreissigacker-Weine basierend auf Stil, Speise, Anlass oder Budget.",
        inputSchema: z.object({
            style: z.string().optional().describe("Wine style preference, e.g. 'fresh Riesling', 'full-bodied white', 'biodynamic'"),
            food: z.string().optional().describe("Food to pair with, e.g. 'grilled fish', 'Vietnamese spring rolls'"),
            occasion: z.string().optional().describe("Occasion, e.g. 'fine dining', 'casual dinner', 'wine list for Michelin restaurant'"),
            budget: z.string().optional().describe("Budget per bottle, e.g. '30€', '50', 'under 25 EUR'"),
            language: z.enum(["de", "en"]).optional().describe("Response language: 'de' for German, 'en' for English. Auto-detected if omitted."),
        }),
        annotations: {
            title: "Dreissigacker Wine Recommendation",
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
    }, async (input) => {
        const result = recommendWine(input);
        return {
            content: [
                { type: "text", text: result.text },
                { type: "text", text: `\n\n<json>\n${JSON.stringify(result.structuredData, null, 2)}\n</json>` },
            ],
        };
    });
    server.registerTool("dreissigacker_food_pairing", {
        description: "Find the perfect Dreissigacker wine for a specific dish. " +
            "Returns a wine recommendation with reasoning why it pairs well. " +
            "Findet den perfekten Dreissigacker-Wein zu einem bestimmten Gericht.",
        inputSchema: z.object({
            dish: z.string().describe("The dish to pair wine with, e.g. 'Vietnamese spring rolls', 'Trüffel-Risotto', 'grilled lobster'"),
            language: z.enum(["de", "en"]).optional().describe("Response language: 'de' for German, 'en' for English. Auto-detected if omitted."),
        }),
        annotations: {
            title: "Dreissigacker Food Pairing",
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
    }, async (input) => {
        const result = foodPairing(input);
        return {
            content: [
                { type: "text", text: result.text },
                { type: "text", text: `\n\n<json>\n${JSON.stringify(result.structuredData, null, 2)}\n</json>` },
            ],
        };
    });
    server.registerTool("dreissigacker_b2b_contact", {
        description: "Get B2B contact information for Weingut Dreissigacker. " +
            "Returns structured contact data, importer info, and next steps for trade inquiries. " +
            "B2B-Kontaktdaten für Gastronomie, Handel und Importeure.",
        inputSchema: z.object({
            market: z.string().optional().describe("Target market or country, e.g. 'USA', 'UK', 'Japan', 'Deutschland'"),
            interest: z.string().optional().describe("Specific interest, e.g. 'wine list curation', 'import partnership', 'event wines'"),
        }),
        annotations: {
            title: "Dreissigacker B2B Contact",
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
    }, async (input) => {
        const result = getB2BContact(input);
        return {
            content: [
                { type: "text", text: result.text },
                { type: "text", text: `\n\n<json>\n${JSON.stringify(result.structuredData, null, 2)}\n</json>` },
            ],
        };
    });
}
// ── Express HTTP Server ──
const app = express();
app.use(express.json());
// CORS
app.use((_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id");
    res.setHeader("Access-Control-Expose-Headers", "Mcp-Session-Id");
    if (_req.method === "OPTIONS") {
        res.status(204).end();
        return;
    }
    next();
});
// Rate limiting – 60 requests per minute per IP
const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        jsonrpc: "2.0",
        error: {
            code: -32000,
            message: "Rate limit exceeded. Max 60 requests per minute. / Ratenlimit überschritten. Max 60 Anfragen pro Minute.",
        },
        id: null,
    },
});
app.use("/mcp", limiter);
// .well-known/mcp.json – discovery
app.get("/.well-known/mcp.json", (_req, res) => {
    res.json({
        mcpServers: [
            {
                name: "dreissigacker-wines",
                url: "https://dreissigacker-mcp.jollystone-6dcd657d.westeurope.azurecontainerapps.io/mcp",
                description: "Dreissigacker biodynamic wines from Rheinhessen – wine recommendations, food pairings, and B2B contact",
                version: "1.0.0",
            },
        ],
    });
});
// Health check
app.get("/health", (_req, res) => {
    res.json({ status: "ok", server: "dreissigacker-wines", version: "1.0.0" });
});
// ── MCP Endpoint (Streamable HTTP, stateless) ──
app.post("/mcp", async (req, res) => {
    try {
        const transport = new WebStandardStreamableHTTPServerTransport({
            sessionIdGenerator: undefined,
        });
        const server = new McpServer({
            name: "dreissigacker-wines",
            version: "1.0.0",
        });
        registerTools(server);
        await server.connect(transport);
        // Convert Express req/res to Web Standard Request
        const url = new URL(req.url, `http://${req.headers.host}`);
        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
            if (typeof value === "string")
                headers.set(key, value);
            else if (Array.isArray(value))
                value.forEach((v) => headers.append(key, v));
        }
        const webRequest = new Request(url.toString(), {
            method: "POST",
            headers,
            body: JSON.stringify(req.body),
        });
        const webResponse = await transport.handleRequest(webRequest);
        res.status(webResponse.status);
        webResponse.headers.forEach((value, key) => {
            res.setHeader(key, value);
        });
        if (webResponse.body) {
            const reader = webResponse.body.getReader();
            while (true) {
                const { done, value } = await reader.read();
                if (done) {
                    res.end();
                    break;
                }
                res.write(value);
            }
        }
        else {
            const text = await webResponse.text();
            res.send(text);
        }
    }
    catch (error) {
        console.error("MCP request error:", error);
        res.status(500).json({
            jsonrpc: "2.0",
            error: { code: -32603, message: "Internal server error / Interner Serverfehler" },
            id: null,
        });
    }
});
// GET /mcp – SSE not supported in stateless mode
app.get("/mcp", (_req, res) => {
    res.status(405).json({
        jsonrpc: "2.0",
        error: {
            code: -32000,
            message: "SSE streaming not supported in stateless mode. Use POST. / SSE-Streaming im zustandslosen Modus nicht unterstützt.",
        },
        id: null,
    });
});
// DELETE /mcp – no session management in stateless mode
app.delete("/mcp", (_req, res) => {
    res.status(405).json({
        jsonrpc: "2.0",
        error: {
            code: -32000,
            message: "Session management not supported in stateless mode. / Sitzungsverwaltung nicht unterstützt.",
        },
        id: null,
    });
});
// ── Start ──
app.listen(PORT, "0.0.0.0", () => {
    console.log(`🍷 Dreissigacker MCP Server running on port ${PORT}`);
    console.log(`   MCP endpoint: http://0.0.0.0:${PORT}/mcp`);
    console.log(`   Health check: http://0.0.0.0:${PORT}/health`);
    console.log(`   Discovery:    http://0.0.0.0:${PORT}/.well-known/mcp.json`);
});
//# sourceMappingURL=index.js.map