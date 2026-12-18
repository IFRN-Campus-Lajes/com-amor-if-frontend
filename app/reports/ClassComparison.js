"use client";

import { useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { monthlySeries } from "./reportData";

const format = new Intl.NumberFormat("pt-BR");
const colors = ["#117968", "#7c3aed"];

export default function ClassComparison({ classes, points, month, months, classId }) {
  const [primary, setPrimary] = useState(classes[0]?.id ?? "");
  const [secondary, setSecondary] = useState("");
  const [mode, setMode] = useState("saldo");
  const first = classId || (classes.some(item => item.id === primary) ? primary : classes[0]?.id);
  const second = secondary !== first && classes.some(item => item.id === secondary) ? secondary : "";
  const selected = [first, second].filter(Boolean);
  const names = selected.map(id => classes.find(item => item.id === id)?.name ?? id);
  const data = monthlySeries(points, months.filter(item => item <= month), selected);
  const anyApplied = points.some(point => point.status === "Aplicado" && point.month <= month && selected.includes(point.id));
  const shortMonth = value => value.slice(0, 3);
  const gains = mode === "ganhos";
  const Chart = gains ? BarChart : LineChart;

  return <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <h2 className="text-xl font-bold">Evolução das turmas</h2>
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 print:hidden" role="group" aria-label="Medida do gráfico">
        {[["saldo", "Saldo acumulado"], ["ganhos", "Ganhos por mês"]].map(([value, label]) => <button
          key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
          className={`rounded-md px-3 py-2 text-sm font-semibold ${mode === value ? "bg-white text-primary-dark shadow-sm" : "text-slate-600"}`}>
          {label}
        </button>)}
      </div>
    </div>
    <div className="mb-4 grid gap-3 sm:grid-cols-2 print:hidden">
      {!classId && <label className="text-sm font-semibold">Turma
        <select className="report-select mt-1 w-full" value={first ?? ""} onChange={event => setPrimary(event.target.value)}>
          {!classes.length && <option value="">Sem turmas</option>}
          {classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>}
      <label className="text-sm font-semibold">Comparar com outra turma
        <select className="report-select mt-1 w-full" value={second} onChange={event => setSecondary(event.target.value)} disabled={classes.length < 2}>
          <option value="">Nenhuma</option>
          {classes.filter(item => item.id !== first).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
    </div>
    {gains && <p className="mb-3 text-sm text-slate-600">Créditos aplicados por mês, antes dos descontos.</p>}
    {!anyApplied || (!gains && data.length < 2)
      ? <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-700">Dados insuficientes para mostrar esta evolução.</p>
      : <>
        <div key={mode} className="report-reveal h-64 w-full min-w-0 sm:h-72 print:hidden">
          <ResponsiveContainer width="100%" height="100%">
            <Chart data={data} margin={{ right: 14 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickFormatter={shortMonth} tick={{ fontSize: 11 }} />
              <YAxis width={52} tickFormatter={value => format.format(value)} tick={{ fontSize: 11 }} />
              <Tooltip formatter={value => format.format(value) + " pts"} />
              <Legend />
              {names.map((name, index) => gains
                ? <Bar key={selected[index]} dataKey={`ganhos${index}`} name={name} fill={colors[index]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                : <Line key={selected[index]} type="linear" dataKey={`saldo${index}`} name={name} stroke={colors[index]} strokeWidth={3} strokeDasharray={index ? "5 3" : undefined} isAnimationActive={false} />)}
            </Chart>
          </ResponsiveContainer>
        </div>
        <details className="mt-2 text-sm print:hidden">
          <summary className="cursor-pointer font-semibold text-primary-dark">Valores por mês</summary>
          <ul className="mt-2 space-y-1">{data.map(item => <li key={item.month}>
            {item.label}: {names.map((name, index) => `${name} ${format.format(item[mode + index])} pts`).join(" · ")}
          </li>)}</ul>
        </details>
        <ul className="hidden text-sm print:block">{data.map(item => <li key={item.month}>
          {item.label}: {names.map((name, index) => `${name} ${format.format(item[mode + index])} pts`).join(" · ")}
        </li>)}</ul>
      </>}
  </section>;
}
