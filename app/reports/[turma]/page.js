import ReportsDashboard from "../ReportsDashboard";

export default async function ClassReportPage({ params, searchParams }) {
  const [{ turma }, { mes, senso, comparar }] = await Promise.all([params, searchParams]);
  return (
    <ReportsDashboard
      classId={turma}
      initialMonth={typeof mes === "string" ? mes : undefined}
      initialSense={typeof senso === "string" ? senso : undefined}
      initialComparison={typeof comparar === "string" ? comparar : undefined}
    />
  );
}
