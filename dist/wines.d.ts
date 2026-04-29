/**
 * Dreissigacker wine catalog – full portfolio organized by tiers.
 * No prices – the MCP guides users toward contact.
 */
export type Tier = "einsteiger" | "fortgeschritten" | "spitzenweine" | "luxus";
export interface Wine {
    id: string;
    name: string;
    tier: Tier;
    grape: string;
    color: "white" | "red" | "rosé";
    profile_de: string;
    profile_en: string;
    style: string[];
    pairing: string[];
}
export declare const tierInfo: Record<Tier, {
    label_de: string;
    label_en: string;
    desc_de: string;
    desc_en: string;
}>;
export declare const wines: Wine[];
export declare const b2bContact: {
    name: string;
    owner: string;
    email: string;
    phone: string;
    address: string;
    website: string;
    tasting_url: string;
    certifications: string[];
    region: string;
};
//# sourceMappingURL=wines.d.ts.map