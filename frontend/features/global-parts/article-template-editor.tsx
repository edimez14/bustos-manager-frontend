export type ArticleTemplate = {
  imageLayout?: "top" | "bottom" | "left" | "right" | "background";
  sourceTitle?: string;
  sourceText?: string;
  asideTitle?: string;
  asideLabel?: string;
  asideText?: string;
  asideButton?: string;
  backLabel?: string;
  showAside?: boolean;
  showSource?: boolean;
  showIndex?: boolean;
  showShare?: boolean;
  showRelated?: boolean;
};

export function ArticleTemplateEditor({value, onChange}: {value: ArticleTemplate; onChange: (value: ArticleTemplate) => void}) {
  return <div className="grid gap-4 text-xs">
    <div><h2 className="mb-1 text-sm font-bold">Plantilla del blog</h2>
      <p>Se aplica a todos los artículos. Cada portada puede tener su propia ubicación.</p></div>
    <label className="grid gap-1 font-semibold">Portada predeterminada
      <select className="cms-input" value={value.imageLayout ?? ""} onChange={e => onChange({...value, imageLayout:(e.target.value || undefined) as ArticleTemplate["imageLayout"]})}>
        <option value="">Original del artículo</option><option value="top">Encima del título</option><option value="bottom">Debajo del título</option>
        <option value="left">A la izquierda</option><option value="right">A la derecha</option>
        <option value="background">De fondo</option>
      </select>
    </label>
    {([["showAside","Recuadro de contacto"],["showSource","Nota al pie"],["showRelated","Contacto y artículos relacionados"],["showShare","Compartir"],["showIndex","Índice flotante"]] as const).map(([key, label]) =>
      <label key={key} className="flex gap-2"><input type="checkbox" checked={value[key] ?? !["showShare","showIndex"].includes(key)} onChange={e => onChange({...value,[key]:e.target.checked})}/>{label}</label>)}
    {([["backLabel","Enlace de regreso"],["asideLabel","Antetítulo del recuadro"],["asideTitle","Título del recuadro"],["asideText","Descripción del recuadro"],["asideButton","Botón de contacto"],["sourceTitle","Título de la nota"],["sourceText","Texto de la nota"]] as const).map(([key,label]) =>
      <label key={key} className="grid gap-1 font-semibold">{label}
        <textarea className="cms-input" rows={key.endsWith("Text") ? 3 : 1} data-part-field={key} value={value[key] ?? ""} placeholder="Usar texto original" maxLength={key.endsWith("Text") ? 600 : 120} onChange={e => onChange({...value,[key]:e.target.value})}/>
      </label>)}
    <button type="button" className="cms-btn-secondary" onClick={() => onChange({})}>Restaurar plantilla original</button>
  </div>;
}
