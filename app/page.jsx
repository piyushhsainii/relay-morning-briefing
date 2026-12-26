import { dataset } from "../lib/data";
import Briefing from "./briefing";
export default function Page() {
  return <Briefing {...dataset} />;
}
