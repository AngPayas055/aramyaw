export default function ProofStrip({
  divisionCount,
}: {
  divisionCount: number | null;
}) {
  return (
    <section className="proof-strip" aria-label="Aramyaw highlights">
      <div>
        <b>2018</b>
        <span>Founded</span>
      </div>

      <div>
        <b>{divisionCount ?? "—"}</b>
        <span>{divisionCount === 1 ? "Division" : "Divisions"}</span>
      </div>

      <div>
        <b>1</b>
        <span>Basketball community</span>
      </div>
    </section>
  );
}