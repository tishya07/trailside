/** Stored list of middle-school NGSS performance expectations the app may tag.
 *  The AI must pick from this list; it never invents a code (PRD R7). */
export const NGSS = [
  { code: "MS-ESS2-1", text: "Cycling of Earth's materials and the energy that drives the process (rock cycle)" },
  { code: "MS-ESS2-2", text: "How geoscience processes such as erosion and deposition have changed Earth's surface at varying scales" },
  { code: "MS-ESS2-4", text: "Cycling of water through Earth's systems driven by sunlight and gravity" },
  { code: "MS-ESS2-5", text: "How the motions and interactions of air masses result in changes in weather" },
  { code: "MS-ESS3-3", text: "Monitoring and minimizing human impact on the environment" },
  { code: "MS-LS1-5", text: "How environmental and genetic factors influence the growth of organisms" },
  { code: "MS-LS2-1", text: "Effects of resource availability on organisms and populations in an ecosystem" },
  { code: "MS-LS2-2", text: "Patterns of interactions among organisms across ecosystems" },
  { code: "MS-LS2-3", text: "Cycling of matter and flow of energy among living and nonliving parts of an ecosystem (food webs)" },
  { code: "MS-LS2-4", text: "How changes to physical or biological parts of an ecosystem affect populations" },
] as const;

export const TOPICS: { label: string; standard: string }[] = [
  { label: "Erosion and deposition", standard: "MS-ESS2-2" },
  { label: "Rock cycle", standard: "MS-ESS2-1" },
  { label: "Water cycle", standard: "MS-ESS2-4" },
  { label: "Weather", standard: "MS-ESS2-5" },
  { label: "Ecosystems and food webs", standard: "MS-LS2-3" },
  { label: "Interactions among organisms", standard: "MS-LS2-2" },
  { label: "Plant growth and environment", standard: "MS-LS1-5" },
  { label: "Human impact on the environment", standard: "MS-ESS3-3" },
];

export const isNgssCode = (c: string) => NGSS.some((n) => n.code === c);
export const defaultStandard = (topic: string) => TOPICS.find((t) => t.label === topic)?.standard ?? "MS-ESS2-2";
