/**
 * MCP tool implementations for Dreissigacker wines.
 * No prices – guides users toward tiers and contact.
 */
import { type Tier } from "./wines.js";
type Lang = "de" | "en";
interface RecommendInput {
    style?: string;
    food?: string;
    occasion?: string;
    budget?: string;
    language?: Lang;
}
export declare function recommendWine(input: RecommendInput): {
    text: string;
    structuredData: {
        query: {
            style?: string;
            food?: string;
            occasion?: string;
            budget?: string;
            language?: Lang;
        };
        wines: {
            id: string;
            name: string;
            tier: Tier;
            grape: string;
            profile: string;
        }[];
        tiers_available: string[];
        contact: {
            email: string;
            phone: string;
        };
    };
};
interface FoodPairingInput {
    dish: string;
    language?: Lang;
}
export declare function foodPairing(input: FoodPairingInput): {
    text: string;
    structuredData: {
        dish: string;
        recommendation: {
            id: string;
            name: string;
            tier: Tier;
            grape: string;
            profile: string;
            reason: string;
        };
        alternative: {
            id: string;
            name: string;
            tier: Tier;
        } | null;
        contact: {
            email: string;
            phone: string;
        };
    };
};
interface B2BContactInput {
    market?: string;
    interest?: string;
}
export declare function getB2BContact(input: B2BContactInput): {
    text: string;
    structuredData: {
        contact: {
            name: string;
            owner: string;
            email: string;
            phone: string;
            address: string;
            website: string;
        };
        certifications: string[];
        region: string;
        market: string | null;
        interest: string | null;
        note: string | null;
        next_step: string;
    };
};
export {};
//# sourceMappingURL=tools.d.ts.map