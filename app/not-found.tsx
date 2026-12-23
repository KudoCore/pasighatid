import { snapshot } from "@/lib/db";
import Shell from "./shell";
export default async function Missing() {
  return <Shell en={false} initial={await snapshot()} path="404" />;
}
