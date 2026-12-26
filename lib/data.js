import raw from "../service-usage.json";
import { clean } from "../usage.mjs";

export const dataset = clean(raw);
