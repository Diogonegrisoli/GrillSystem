export default function PaginaNaoEncontrada({ aoNavegar }) {
  return (
    <section className="grid min-h-80 place-items-center rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
      <div>
        <strong className="block text-xl">Página não encontrada</strong>
        <button className="mt-5 rounded-lg bg-brand-700 px-5 py-3 font-semibold text-white" onClick={() => aoNavegar('dashboard')}>
          Voltar à visão geral
        </button>
      </div>
    </section>
  )
}
