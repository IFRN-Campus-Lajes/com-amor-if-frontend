import { FaArrowTrendDown, FaArrowTrendUp, FaMedal } from "react-icons/fa6";
import { reportInsights, senseColors } from "./reportData";

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export default function ReportInsights({ points, singleClass }) {
  const { best, improvement, rules } = reportInsights(points);
  if (!best) return null;

  const improvementCriterion = singleClass
    ? "Senso com o menor saldo de pontos aplicados no mês."
    : "Senso com o menor saldo médio entre as turmas com pontos aplicados nele no mês.";
  const cards = [
    { title: "Ponto forte", data: best, Icon: FaArrowTrendUp, style: "text-emerald-800 bg-emerald-50" },
    { title: "Onde melhorar", data: improvement, titleHint: improvementCriterion, Icon: FaArrowTrendDown, style: "text-rose-800 bg-rose-50" },
  ];
  return <section aria-labelledby="report-insights">
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="report-insights" className="text-xl font-bold">Destaques do mês</h2>
      <p className="text-xs text-slate-600">{singleClass ? "Saldo por Senso" : "Saldo médio por turma com registros aplicados no Senso"}</p>
    </div>
    <div className="grid gap-3 md:grid-cols-3">
      {cards.map(({ title, data, titleHint, Icon, style }) => <article key={title} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${style}`}><Icon aria-hidden="true" /></span>
          <h3 className="text-sm font-semibold text-slate-700" title={titleHint}>{title}</h3>
        </div>
        {data ? <>
          <p className="mt-3 flex items-center gap-2 break-words font-bold text-slate-950">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: senseColors[data.name] ?? "#64748b" }} aria-hidden="true" />
            {data.name}
          </p>
          <p className="mt-1 text-sm tabular-nums text-slate-600">{number.format(data.average)} pts{singleClass ? "" : ` · ${data.coverage} ${data.coverage === 1 ? "turma" : "turmas"}`}</p>
        </> : <p className="mt-3 text-sm text-slate-600">São necessários ao menos dois Sensos com saldos diferentes.</p>}
      </article>)}
      <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-800"><FaMedal aria-hidden="true" /></span>
          <h3 className="text-sm font-semibold text-slate-700">Regras que mais renderam</h3>
        </div>
        {rules.length ? <ol className="mt-2 divide-y divide-slate-100">
          {rules.slice(0, 3).map(rule => <li key={JSON.stringify([rule.sense, rule.name])} className="flex justify-between gap-2 py-2 text-sm">
            <div className="min-w-0"><p className="break-words font-medium">{rule.name}</p><p className="text-xs text-slate-600">{rule.sense} · {rule.count} {rule.count === 1 ? "lançamento" : "lançamentos"}</p></div>
            <strong className="shrink-0 whitespace-nowrap text-emerald-800">+{number.format(rule.credit)} pts</strong>
          </li>)}
        </ol> : <p className="mt-3 text-sm text-slate-600">Sem créditos aplicados neste mês.</p>}
      </article>
    </div>
  </section>;
}
