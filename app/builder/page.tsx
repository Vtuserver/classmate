import { getBuilder } from "@/lib/builder";
import { BuilderCard } from "@/app/builder-card";
export const dynamic = "force-dynamic";

export default async function Page() {
  const b = await getBuilder();
  return <div className="card"><h1>About the Builder</h1>{b?.name ? <BuilderCard b={b} /> : <p>Details are coming soon.</p>}<p><a href="/">Home</a></p></div>;
}
