"use client";
import { useEffect, useState } from "react";

export function rememberLanguage(lang:string) {
  document.cookie = "bustos_locale="+lang+"; Path=/; Max-Age=31536000; SameSite=Lax";
}
export function ContentLanguage({locale,onSwitch}:{locale:string;onSwitch?:()=>Promise<void>}) {
  const [busy,setBusy]=useState(false);
  useEffect(()=>{if(locale) rememberLanguage(locale)},[locale]);
  return <div role="group" aria-label="Idioma del contenido" className="inline-flex shrink-0 rounded-lg bg-stone-100 p-0.5 text-xs font-bold text-stone-700">
    {["es","en"].map(lang=><button key={lang} type="button"
      aria-pressed={lang===locale} aria-label={lang==="es"?"Cambiar a español":"Cambiar a inglés"}
      title={lang!==locale&&!onSwitch?"Sin traducción vinculada":"Idioma del contenido"}
      className={"rounded-md px-2 py-1.5 "+(lang===locale?"bg-cms-action text-white":"hover:bg-white")}
      disabled={busy||!onSwitch||lang===locale}
      onClick={async()=>{setBusy(true);try{await onSwitch?.()}finally{setBusy(false)}}}>{lang.toUpperCase()}</button>)}
  </div>
}
